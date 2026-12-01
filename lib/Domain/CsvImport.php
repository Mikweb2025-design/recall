<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/** CSV / TSV import: detects the separator, honours quotes, maps columns. */
class CsvImport {
	/** @return string[] */
	public static function splitLine(string $line, string $sep): array {
		$out = [];
		$cur = '';
		$inQuotes = false;
		$len = strlen($line);
		for ($i = 0; $i < $len; $i++) {
			$ch = $line[$i];
			if ($ch === '"') {
				if ($inQuotes && $i + 1 < $len && $line[$i + 1] === '"') {
					$cur .= '"';
					$i++;
					continue;
				}
				$inQuotes = !$inQuotes;
				continue;
			}
			if (!$inQuotes && $ch === $sep) {
				$out[] = $cur;
				$cur = '';
				continue;
			}
			$cur .= $ch;
		}
		$out[] = $cur;
		return array_map('trim', $out);
	}

	public static function detectSeparator(string $head): string {
		$counts = [';' => 0, "\t" => 0, ',' => 0];
		$inQuotes = false;
		$len = strlen($head);
		for ($i = 0; $i < $len; $i++) {
			$ch = $head[$i];
			if ($ch === '"') {
				if ($inQuotes && $i + 1 < $len && $head[$i + 1] === '"') {
					$i++;
					continue;
				}
				$inQuotes = !$inQuotes;
				continue;
			}
			if (!$inQuotes && isset($counts[$ch])) {
				$counts[$ch]++;
			}
		}
		$best = ',';
		$bestCount = 0;
		foreach (["\t", ';', ','] as $candidate) {
			if ($counts[$candidate] > $bestCount) {
				$best = $candidate;
				$bestCount = $counts[$candidate];
			}
		}
		return $best;
	}

	/**
	 * Parses the CSV. Column mapping: 0 based indexes for front, back, tags.
	 * When the first row looks like a header ("front"/"back"/"vorne"/"hinten"…), it is skipped.
	 *
	 * @return array{
	 *   cards:array<int,array{front:string,back:string,tags:string}>,
	 *   skipped:int,total:int,separator:string,
	 *   errors:array<int,array{line:int,reason:string}>
	 * }
	 */
	public static function parse(string $csv, int $frontCol = 0, int $backCol = 1, int $tagCol = -1): array {
		$csv = str_replace(["\r\n", "\r"], "\n", $csv);
		$csv = preg_replace('/^\xEF\xBB\xBF/', '', $csv) ?? $csv;
		$lines = preg_split('/\n/u', $csv) ?: [];
		$empty = ['cards' => [], 'skipped' => 0, 'total' => 0, 'separator' => ',', 'errors' => []];
		if ($lines === []) {
			return $empty;
		}
		$first = '';
		foreach ($lines as $line) {
			if (trim($line) !== '') {
				$first = $line;
				break;
			}
		}
		$sep = self::detectSeparator($first);
		$cards = [];
		$errors = [];
		$seen = [];
		$skipped = 0;
		$total = 0;
		$headerSeen = false;
		foreach ($lines as $i => $line) {
			if (trim($line) === '') {
				continue;
			}
			$cols = self::splitLine($line, $sep);
			if (!$headerSeen) {
				$headerSeen = true;
				if (self::looksLikeHeader($cols)) {
					continue;
				}
			}
			$total++;
			$lineNo = $i + 1;
			$front = Validator::text((string)($cols[$frontCol] ?? ''), Validator::MAX_FRONT);
			$back = Validator::text((string)($cols[$backCol] ?? ''), Validator::MAX_BACK);
			$tags = $tagCol >= 0 ? Validator::tags((string)($cols[$tagCol] ?? '')) : '';
			if ($front === '' && $back === '') {
				$skipped++;
				$errors[] = ['line' => $lineNo, 'reason' => 'empty_row'];
				continue;
			}
			if ($front === '') {
				$skipped++;
				$errors[] = ['line' => $lineNo, 'reason' => 'missing_front'];
				continue;
			}
			if ($back === '') {
				$skipped++;
				$errors[] = ['line' => $lineNo, 'reason' => 'missing_back'];
				continue;
			}
			$checksum = Validator::checksum($front);
			if (isset($seen[$checksum])) {
				$skipped++;
				$errors[] = ['line' => $lineNo, 'reason' => 'duplicate'];
				continue;
			}
			$seen[$checksum] = true;
			$cards[] = ['front' => $front, 'back' => $back, 'tags' => $tags];
			if (count($cards) >= 20000) {
				break;
			}
		}
		return ['cards' => $cards, 'skipped' => $skipped, 'total' => $total, 'separator' => $sep, 'errors' => $errors];
	}

	public static function looksLikeHeader(array $cols): bool {
		$known = ['front', 'back', 'vorne', 'hinten', 'domanda', 'risposta', 'question', 'answer', 'frage', 'antwort', 'tags', 'tag'];
		$hits = 0;
		foreach ($cols as $c) {
			$value = trim((string)$c);
			if (function_exists('mb_strtolower')) {
				$value = mb_strtolower($value, 'UTF-8');
			} else {
				$value = strtolower($value);
			}
			if (in_array($value, $known, true)) {
				$hits++;
			}
		}
		return $hits >= 2;
	}
}
