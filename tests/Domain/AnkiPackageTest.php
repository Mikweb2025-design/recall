<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\AnkiPackage;
use OCA\Recall\Tests\TestCase;

/** Real packages from tests/fixtures/anki plus hostile archives: the importer must refuse, never crash or escape. */
class AnkiPackageTest extends TestCase {
	private function tmp(string $suffix = '.apkg'): string {
		return sys_get_temp_dir() . '/recall-test-' . bin2hex(random_bytes(4)) . $suffix;
	}

	private function fail(callable $fn): string {
		try {
			$fn();
			return 'no exception';
		} catch (\RuntimeException $e) {
			return $e->getMessage();
		}
	}

	public function tests(): array {
		return [
			'a basic package yields cards' => function (): void {
				$notes = (new AnkiPackage())->importNotes(dirname(__DIR__) . '/fixtures/anki/sample-basic.apkg');
				$this->assertTrue(count($notes) > 0, 'cards found');
				$this->assertTrue($notes[0]['front'] !== '' && $notes[0]['back'] !== '', 'front and back filled');
			},
			'a file that is not a zip is refused' => function (): void {
				$f = $this->tmp();
				file_put_contents($f, str_repeat('not a zip ', 100));
				$this->assertSame('not_zip', $this->fail(fn () => (new AnkiPackage())->importNotes($f)));
				unlink($f);
			},
			'a zip without a collection is refused' => function (): void {
				if (!class_exists(\ZipArchive::class)) {
					return;
				}
				$f = $this->tmp();
				$z = new \ZipArchive();
				$z->open($f, \ZipArchive::CREATE);
				$z->addFromString('readme.txt', 'hello');
				$z->close();
				$this->assertSame('no_collection', $this->fail(fn () => (new AnkiPackage())->importNotes($f)));
				unlink($f);
			},
			'a collection that is not SQLite is refused' => function (): void {
				if (!class_exists(\ZipArchive::class)) {
					return;
				}
				$f = $this->tmp();
				$z = new \ZipArchive();
				$z->open($f, \ZipArchive::CREATE);
				$z->addFromString('collection.anki2', 'this is not a database');
				$z->close();
				$this->assertSame('invalid_collection', $this->fail(fn () => (new AnkiPackage())->importNotes($f)));
				unlink($f);
			},
			'path traversal entries are never written outside the work directory' => function (): void {
				if (!class_exists(\ZipArchive::class)) {
					return;
				}
				$marker = sys_get_temp_dir() . '/recall-escape-' . bin2hex(random_bytes(4));
				$f = $this->tmp();
				$z = new \ZipArchive();
				$z->open($f, \ZipArchive::CREATE);
				$z->addFromString('../../' . basename($marker), 'pwned');
				$z->addFromString('../collection.anki2', 'nope');
				$z->addFromString('collection.anki2', 'not sqlite');
				$z->close();
				$this->fail(fn () => (new AnkiPackage())->importNotes($f));
				$this->assertTrue(!file_exists($marker) && !file_exists(sys_get_temp_dir() . '/../' . basename($marker)), 'nothing escaped');
				unlink($f);
			},
			'a zip bomb (huge declared collection) is refused before extraction' => function (): void {
				if (!class_exists(\ZipArchive::class)) {
					return;
				}
				$f = $this->tmp();
				$z = new \ZipArchive();
				$z->open($f, \ZipArchive::CREATE);
				/* 600 MB of zeros compresses to a few hundred KB: must trip MAX_DB_BYTES. */
				$big = $this->tmp('.bin');
				$h = fopen($big, 'wb');
				ftruncate($h, 600 * 1024 * 1024);
				fclose($h);
				$z->addFile($big, 'collection.anki2');
				$z->close();
				unlink($big);
				$this->assertTrue(filesize($f) < 5 * 1024 * 1024, 'archive is small');
				$start = microtime(true);
				$this->assertSame('too_large', $this->fail(fn () => (new AnkiPackage())->importNotes($f)));
				$this->assertTrue(microtime(true) - $start < 5.0, 'refused quickly');
				unlink($f);
			},
		];
	}
}
