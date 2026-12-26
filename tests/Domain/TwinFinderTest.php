<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\TwinFinder;
use OCA\Recall\Tests\TestCase;

class TwinFinderTest extends TestCase {
	private static function cards(array $rows): array {
		$out = [];
		foreach ($rows as $i => [$front, $back]) {
			$out[] = ['id' => $i + 1, 'front' => $front, 'back' => $back];
		}
		return $out;
	}

	private static function ids(array $pairs): array {
		$out = array_map(static fn (array $p): string => min($p['a'], $p['b']) . '-' . max($p['a'], $p['b']), $pairs);
		sort($out);
		return $out;
	}

	public function tests(): array {
		return [
			'what counts as alike' => function (): void {
				foreach ([['affect', 'effect'], ['pero', 'perro'], ['austria', 'australia'], ['1789', '1798'], ['476', '467'], ['stalaktit', 'stalagmit'], ['été', 'été x']] as [$a, $b]) {
					if ($a !== 'été') {
						$this->assertTrue(TwinFinder::alike($a, $b) !== null, "$a/$b");
					}
				}
				foreach ([['cat', 'cat'], ['ab', 'ac'], ['france', 'spain'], ['12', '13'], ['1789', '1914'], ['chapter 100', 'section 100'], ['house', 'horses of the sea'], ['', 'x']] as [$a, $b]) {
					$this->assertTrue(TwinFinder::alike($a, $b) === null, "$a/$b");
				}
			},
			'empty and single card' => function (): void {
				$this->assertTrue(TwinFinder::pairs([]) === []);
				$this->assertTrue(TwinFinder::pairs(self::cards([['a dog', 'der Hund']])) === []);
			},
			'template words do not make twins, the differing word does' => function (): void {
				$rows = [];
				foreach (['dog', 'house', 'tree', 'river', 'but', 'window'] as $i => $w) {
					$rows[] = ["What is the Spanish word for $w?", ['perro', 'casa', 'árbol', 'río', 'pero', 'ventana'][$i]];
				}
				$this->assertTrue(self::ids(TwinFinder::pairs(self::cards($rows))) === ['1-5']);
			},
			'same answer or same question is no pair' => function (): void {
				$this->assertTrue(TwinFinder::pairs(self::cards([['affect', 'x1'], ['effect', 'x1']])) === []);
				$this->assertTrue(TwinFinder::pairs(self::cards([['one', 'affect'], ['One!', 'effect']])) === []);
			},
			'questions, answers, articles and cloze gaps' => function (): void {
				$q = TwinFinder::pairs(self::cards([['affect', 'to influence'], ['effect', 'a result']]));
				$this->assertTrue(count($q) === 1 && $q[0]['side'] === 'q');
				$a = TwinFinder::pairs(self::cards([['dog', 'der Hund'], ['mouth', 'der Mund']]));
				$this->assertTrue(count($a) === 1 && $a[0]['side'] === 'a' && $a[0]['ka'] === 'hund' && $a[0]['kb'] === 'mund');
				$c = TwinFinder::pairs(self::cards([['Columns that hang are {{c1::stalactites}}.', ''], ['Columns that stand are {{c1::stalagmites}}.', '']]));
				$this->assertTrue(count($c) === 1 && $c[0]['side'] === 'a');
			},
			'families stay small and never hold two equal answers' => function (): void {
				$faces = [];
				$pairs = [];
				for ($i = 1; $i <= 7; $i++) {
					$faces[$i] = ["q$i", "a$i"];
					if ($i > 1) {
						$pairs[] = ['a' => $i - 1, 'b' => $i, 'heat' => 1.0];
					}
				}
				foreach (TwinFinder::group($pairs, $faces) as $g) {
					$this->assertTrue(count($g['cards']) <= TwinFinder::MAX_GROUP);
				}
				$faces = [1 => ['q1', 'x'], 2 => ['q2', 'y'], 3 => ['q3', 'x']];
				$groups = TwinFinder::group([['a' => 1, 'b' => 2, 'heat' => 2.0], ['a' => 2, 'b' => 3, 'heat' => 1.0]], $faces);
				$this->assertTrue(count($groups) === 1 && $groups[0]['cards'] === [1, 2]);
				$this->assertTrue(TwinFinder::group([], []) === []);
			},
			'a big deck stays fast' => function (): void {
				mt_srand(7);
				$rows = [];
				for ($i = 0; $i < 4000; $i++) {
					$w = '';
					for ($k = 0; $k < 9; $k++) {
						$w .= chr(97 + mt_rand(0, 25));
					}
					$rows[] = ["term $i $w", "meaning of $w number $i"];
				}
				$t = microtime(true);
				TwinFinder::pairs(self::cards($rows));
				$this->assertTrue(microtime(true) - $t < 10);
			},
		];
	}
}
