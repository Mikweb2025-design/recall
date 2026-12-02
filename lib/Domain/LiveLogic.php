<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/** Pure rules of the class Live-Quiz: question building and scoring. No framework code. */
final class LiveLogic {
	public const COUNTDOWN_MS = 3000;
	public const GRACE_MS = 1000;
	public const MIN_CARDS = 4;

	public static function plain(string $s, int $max = 140): string {
		$s = preg_replace('/<br\s*\/?>/i', ' ', $s) ?? '';
		$s = strip_tags($s);
		$s = preg_replace('/!\[[^\]]*\]\([^)]*\)/', '', $s) ?? '';
		$s = preg_replace('/\[([^\]]+)\]\([^)]*\)/', '$1', $s) ?? '';
		$s = preg_replace('/[*_`#>~]+/', '', $s) ?? '';
		$s = trim((string)preg_replace('/\s+/u', ' ', $s));
		if (function_exists('mb_strlen') && mb_strlen($s, 'UTF-8') > $max) {
			$s = mb_substr($s, 0, $max - 1, 'UTF-8') . '…';
		}
		return $s;
	}

	/**
	 * @param array<int,array{id?:int|string,front:string,back:string}> $cards
	 * @return array<int,array{id:int,q:string,options:string[],correct:int}>
	 */
	/**
	 * Multiple-choice questions from $cards. Wrong options come from $distractors (defaults to $cards),
	 * so a small selection still gets plausible options from the whole deck.
	 */
	public static function buildQuestions(array $cards, int $n, array $distractors = [], bool $ordered = false): array {
		$norm = static function (array $list): array {
			$pool = [];
			$seen = [];
			foreach ($list as $c) {
				$q = self::plain((string)($c['front'] ?? ''), 160);
				$a = self::plain((string)($c['back'] ?? ''), 90);
				$key = function_exists('mb_strtolower') ? mb_strtolower($a, 'UTF-8') : strtolower($a);
				if ($q === '' || $a === '' || isset($seen[$key])) {
					continue;
				}
				$seen[$key] = true;
				$pool[] = ['id' => (int)($c['id'] ?? 0), 'q' => $q, 'a' => $a];
			}
			return $pool;
		};
		$pool = $norm($cards);
		$wrong = $norm($distractors === [] ? $cards : array_merge($distractors, $cards));
		if ($pool === [] || count($wrong) < self::MIN_CARDS) {
			return [];
		}
		if (!$ordered) {
			shuffle($pool);
		}
		$out = [];
		foreach (array_slice($pool, 0, max(1, $n)) as $c) {
			$others = array_values(array_filter($wrong, static fn (array $x): bool => $x['a'] !== $c['a']));
			shuffle($others);
			$opts = [$c['a']];
			foreach (array_slice($others, 0, 3) as $o) {
				$opts[] = $o['a'];
			}
			shuffle($opts);
			$out[] = ['id' => $c['id'], 'q' => $c['q'], 'options' => $opts, 'correct' => (int)array_search($c['a'], $opts, true)];
		}
		return $out;
	}

	/** 500–1000 depending on speed, plus 100 per previous correct answer in a row (max 500). */
	public static function points(int $elapsedMs, int $totalMs, int $newStreak): int {
		$totalMs = max(1000, $totalMs);
		$elapsedMs = max(0, min($elapsedMs, $totalMs));
		$base = (int)round(1000 * (1 - 0.5 * ($elapsedMs / $totalMs)));
		return $base + min(max($newStreak - 1, 0), 5) * 100;
	}

	/** Is an answer arriving at $nowMs acceptable for a question that started at $startedMs? */
	public static function answerWindowOpen(int $nowMs, int $startedMs, int $totalMs): bool {
		return $nowMs >= $startedMs && $nowMs <= $startedMs + $totalMs + self::GRACE_MS;
	}

	public static function nick(string $raw, string $fallback): string {
		$s = self::plain($raw, 20);
		$s = preg_replace('/[\x00-\x1F]/u', '', $s) ?? '';
		return $s !== '' ? $s : self::plain($fallback, 20);
	}

	public static function anonymousNick(): string {
		$a = ['Fuchs', 'Tiger', 'Panda', 'Delfin', 'Falke', 'Koala', 'Otter', 'Luchs', 'Adler', 'Igel'];
		$b = ['Blitz', 'Turbo', 'Pixel', 'Nova', 'Mega', 'Cosmo', 'Rocket', 'Ninja'];
		return $a[array_rand($a)] . $b[array_rand($b)] . random_int(10, 99);
	}

	public static function code(): string {
		return str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
	}
}
