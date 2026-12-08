<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCA\Recall\Domain\AnkiPackage;
use OCA\Recall\Domain\CsvImport;
use OCA\Recall\Domain\Validator;

/**
 * CSV/TSV and Anki import. Files are processed right away: the archive is small enough
 * for a request (limits: 20 MB CSV, 200 MB / 50 000 notes APKG) and the record in
 * `recall_imports` gives the UI a stable status to poll, also when the browser retries.
 */
class Imports {
	public const MAX_CSV_BYTES = 20 * 1024 * 1024;
	public const MAX_APKG_BYTES = 200 * 1024 * 1024;
	public const MAX_NOTES = 50000;

	public function __construct(
		private Store $store,
		private Access $access,
		private Decks $decks,
	) {
	}

	/**
	 * @param array{name?:string,tmp_name?:string,error?:int,size?:int} $file
	 * @param array{front?:int,back?:int,tags?:int}|null $mapping
	 * @return array{importId:int,status:string,total:int,imported:int,skipped:int,message:string}
	 */
	public function csv(?int $deckId, array $file, ?array $mapping, string $separator = '', string $title = '', string $lang = 'de'): array {
		$uid = $this->access->uid();
		$tmp = (string)($file['tmp_name'] ?? '');
		$name = (string)($file['name'] ?? 'import.csv');
		if ($tmp === '' || !is_file($tmp)) {
			throw new \RuntimeException('upload_missing');
		}
		if ((int)($file['size'] ?? 0) > self::MAX_CSV_BYTES) {
			throw new \RuntimeException('file_too_large');
		}
		$raw = (string)file_get_contents($tmp);
		/* Refuse before any deck is created: a zip/Anki file in the CSV box, or a file without a single usable row. */
		if (str_starts_with($raw, "PK\x03\x04")) {
			throw new \RuntimeException('wrong_type');
		}
		$probe = CsvImport::parse($raw, 0, 1, -1);
		if ($probe['cards'] === []) {
			throw new \RuntimeException('empty_import');
		}
		$deckId = $this->targetDeck($deckId, $title, $lang);
		$importId = $this->store->createImport($uid, $deckId, 'csv', $name);
		try {
			$mapped = $this->mapping($mapping);
			$result = $this->decks->importCsv($deckId, $raw, $mapped['front'], $mapped['back'], $mapped['tags']);
			$message = '';
			if ($result['skipped'] > 0) {
				$message = 'skipped_duplicates_or_empty';
			}
			$this->store->finishImport($importId, 'done', $result['total'], $result['added'], $result['skipped'], $message);
		} catch (\Throwable $e) {
			$this->store->finishImport($importId, 'error', 0, 0, 0, $e->getMessage());
			throw $e;
		}
		return [
			'importId' => $importId,
			'status' => 'done',
			'deckId' => $deckId,
			'total' => $result['total'],
			'imported' => $result['added'],
			'skipped' => $result['skipped'],
			'message' => $message,
		];
	}

	/**
	 * @param array{name?:string,tmp_name?:string,error?:int,size?:int} $file
	 * @return array{importId:int,status:string,total:int,imported:int,skipped:int,message:string}
	 */
	public function anki(?int $deckId, array $file, string $title = '', string $lang = 'de'): array {
		$uid = $this->access->uid();
		$tmp = (string)($file['tmp_name'] ?? '');
		$name = (string)($file['name'] ?? 'deck.apkg');
		if ($tmp === '' || !is_file($tmp)) {
			throw new \RuntimeException('upload_missing');
		}
		if ((int)($file['size'] ?? filesize($tmp)) > self::MAX_APKG_BYTES) {
			throw new \RuntimeException('file_too_large');
		}
		$title = $title !== '' ? $title : (preg_replace('/\.apkg$/i', '', $name) ?: 'Anki import');
		/* Read the package first: a broken file must not leave an empty deck behind. */
		try {
			$notes = (new AnkiPackage())->importNotes($tmp);
		} catch (\Throwable $e) {
			$this->store->finishImport($this->store->createImport($uid, $deckId, 'anki', $name), 'error', 0, 0, 0, $e->getMessage());
			throw $e;
		}
		if (count($notes) > self::MAX_NOTES) {
			throw new \RuntimeException('too_many_notes');
		}
		$deckId = $this->targetDeck($deckId, $title, $lang);
		$importId = $this->store->createImport($uid, $deckId, 'anki', $name);
		try {
			$added = 0;
			$skipped = 0;
			$room = max(0, Decks::MAX_CARDS_PER_DECK - $this->store->cardCount($deckId));
			foreach ($notes as $note) {
				if ($added >= $room) {
					$skipped++;
					continue;
				}
				$front = Validator::text((string)($note['front'] ?? ''), Validator::MAX_FRONT);
				$back = Validator::text((string)($note['back'] ?? ''), Validator::MAX_BACK);
				if ($front === '' || $back === '') {
					$skipped++;
					continue;
				}
				$id = $this->store->insertCard($deckId, $front, $back, Validator::tags((string)($note['tags'] ?? '')), Validator::checksum($front), 'anki');
				$id === null ? $skipped++ : $added++;
			}
			$message = '';
			$this->store->finishImport($importId, 'done', count($notes), $added, $skipped, $message);
		} catch (\Throwable $e) {
			$this->store->finishImport($importId, 'error', 0, 0, 0, $e->getMessage());
			throw $e;
		}
		return [
			'importId' => $importId,
			'status' => 'done',
			'deckId' => $deckId,
			'total' => count($notes),
			'imported' => $added,
			'skipped' => $skipped,
			'message' => $message,
		];
	}

	public function status(int $id): array {
		$row = $this->store->import($id, $this->access->uid());
		if ($row === null) {
			throw new \RuntimeException('not_found');
		}
		return [
			'importId' => (int)$row['id'],
			'status' => (string)$row['status'],
			'kind' => (string)$row['kind'],
			'filename' => (string)$row['filename'],
			'deckId' => $row['deck_id'] === null ? null : (int)$row['deck_id'],
			'total' => (int)$row['total'],
			'imported' => (int)$row['imported'],
			'skipped' => (int)$row['skipped'],
			'message' => (string)($row['message'] ?? ''),
			'createdAt' => gmdate('c', (int)$row['created_at']),
			'finishedAt' => $row['finished_at'] === null ? null : gmdate('c', (int)$row['finished_at']),
		];
	}

	/** Decides where the cards go: an existing deck the user may edit, or a new one. */
	private function targetDeck(?int $deckId, string $title, string $lang): int {
		if ($deckId !== null && $deckId > 0) {
			if (!$this->access->canEdit($deckId)) {
				throw new \RuntimeException('forbidden');
			}
			return $deckId;
		}
		$deck = $this->decks->create([
			'title' => $title !== '' ? $title : 'Import',
			'lang' => Validator::lang($lang),
			'color' => '#0d9488',
		]);
		return (int)$deck['id'];
	}

	/** @param array{front?:int,back?:int,tags?:int}|null $mapping */
	private function mapping(?array $mapping): array {
		return [
			'front' => max(0, (int)($mapping['front'] ?? 0)),
			'back' => max(0, (int)($mapping['back'] ?? 1)),
			'tags' => isset($mapping['tags']) && $mapping['tags'] !== null && $mapping['tags'] !== '' ? (int)$mapping['tags'] : -1,
		];
	}

	/** Parses a mapping sent as JSON string or repeated form fields. */
	public function parseMapping(mixed $raw): ?array {
		if (is_array($raw)) {
			return $raw;
		}
		if (is_string($raw) && $raw !== '') {
			$decoded = json_decode($raw, true);
			return is_array($decoded) ? $decoded : null;
		}
		return null;
	}

	/** First rows and detected separator, used by the mapping preview. */
	public function preview(string $raw, int $lines = 5): array {
		$parsed = CsvImport::parse($raw, 0, 1, -1);
		$sep = $parsed['separator'] ?? ',';
		$csv = preg_replace('/^\xEF\xBB\xBF/', '', str_replace("\r\n", "\n", $raw)) ?? $raw;
		$first = preg_split('/\n/u', trim($csv))[0] ?? '';
		return [
			'header' => CsvImport::splitLine($first, $sep),
			'rows' => array_slice($parsed['cards'], 0, $lines),
			'separator' => $sep,
			'total' => $parsed['total'],
		];
	}
}
