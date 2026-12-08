<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/** Input normalisation shared by the controllers and the tests. */
class Validator {
	public const MAX_FRONT = 2000;
	public const MAX_BACK = 4000;
	public const MAX_TAGS = 10;
	public const MAX_TAG_LEN = 30;

	/** Normalises a card side: trims, unifies newlines, removes control chars. */
	public static function text(string $raw, int $max = self::MAX_FRONT): string {
		$s = str_replace(["\r\n", "\r"], "\n", $raw);
		$s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $s) ?? '';
		$s = trim($s);
		if (function_exists('mb_substr')) {
			$s = mb_substr($s, 0, $max, 'UTF-8');
		}
		return $s;
	}

	/** Stable fingerprint of the front side: detects duplicates inside a deck. */
	public static function checksum(string $front): string {
		$norm = self::text($front);
		$norm = function_exists('mb_strtolower') ? mb_strtolower($norm, 'UTF-8') : strtolower($norm);
		$norm = preg_replace('/\s+/u', ' ', $norm) ?? $norm;
		return sha1(trim($norm));
	}

	public static function tags(string $raw): string {
		$parts = preg_split('/[,;]+/u', $raw) ?: [];
		$out = [];
		foreach ($parts as $p) {
			$p = trim($p);
			$p = ltrim($p, '#');
			$p = trim($p, " \t\n\r\0\x0B.,;:");
			$p = preg_replace('/\s+/u', '-', $p) ?? $p;
			$p = function_exists('mb_substr') ? mb_substr($p, 0, self::MAX_TAG_LEN, 'UTF-8') : substr($p, 0, self::MAX_TAG_LEN);
			if ($p === '' || in_array($p, $out, true)) {
				continue;
			}
			$out[] = $p;
			if (count($out) >= self::MAX_TAGS) {
				break;
			}
		}
		return implode(',', $out);
	}

	public static function title(string $raw): string {
		$t = self::text($raw, 200);
		return $t === '' ? 'Untitled' : $t;
	}

	public static function color(string $raw): string {
		return preg_match('/^#[0-9a-fA-F]{6}$/', $raw) ? strtolower($raw) : '#0d9488';
	}

	public static function lang(string $raw): string {
		$l = strtolower(substr($raw, 0, 2));
		return in_array($l, self::LANGS, true) ? $l : 'de';
	}

	/** Languages usually taught in German schools and universities (plus the UI languages). */
	public const LANGS = ['de', 'en', 'it', 'fr', 'es', 'la', 'tr', 'ru', 'pl', 'pt', 'ar', 'uk', 'nl', 'el'];

	public const SCHOOL_TYPES = ['grundschule', 'foerderschule', 'hauptschule', 'realschule', 'gymnasium', 'gesamtschule', 'berufsschule', 'oberstufe_beruf', 'uni', 'weiterbildung'];

	/** Lowercase key such as a subject id; empty if invalid. */
	public static function key(mixed $raw, int $max = 32): string {
		$s = strtolower(trim((string)$raw));
		return preg_match('/^[a-z0-9_]{1,' . $max . '}$/', $s) ? $s : '';
	}

	public static function schoolType(mixed $raw): string {
		$s = self::key($raw, 24);
		return in_array($s, self::SCHOOL_TYPES, true) ? $s : '';
	}

	/** Grade: 1-13, L1-L3 (Lehrjahr), S1-S14 (Semester), M (Master). */
	public static function grade(mixed $raw): string {
		$s = strtoupper(trim((string)$raw));
		return preg_match('/^(1[0-3]|[1-9]|L[1-4]|S([1-9]|1[0-4])|M|)$/', $s) ? $s : '';
	}

	public static function date(mixed $raw): string {
		$s = trim((string)$raw);
		return preg_match('/^\d{4}-\d{2}-\d{2}$/', $s) && strtotime($s) !== false ? $s : '';
	}

	public static function dailyLimit(mixed $raw): int {
		$n = (int)$raw;
		if ($n <= 0) {
			return 100;
		}
		return max(10, min(500, $n));
	}

	public static function rating(mixed $raw): int {
		$n = (int)$raw;
		return max(1, min(4, $n));
	}

	public static function clientId(string $raw): string {
		return preg_match('/^[A-Za-z0-9_-]{8,64}$/', $raw) ? $raw : bin2hex(random_bytes(16));
	}

	/** Splits a raw card list ("front | back" per line) for quick entry. */
	public static function bulk(string $raw): array {
		$out = [];
		foreach (preg_split('/\n/u', $raw) ?: [] as $line) {
			$line = trim($line);
			if ($line === '') {
				continue;
			}
			$parts = preg_split('/\s*[|\t]\s*/u', $line, 2) ?: [];
			if (count($parts) < 2) {
				continue;
			}
			$front = self::text($parts[0], self::MAX_FRONT);
			$back = self::text($parts[1], self::MAX_BACK);
			if ($front === '' || $back === '') {
				continue;
			}
			$out[] = ['front' => $front, 'back' => $back];
		}
		return $out;
	}
}
