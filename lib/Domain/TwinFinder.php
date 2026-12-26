<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Twin Cards: cards of one deck whose question or answer looks almost like another one's
 * (affect / effect, pero / perro, 476 / 467). Pure spelling comparison, no dictionary and no AI.
 * Words that most cards of a deck share ("What does … mean?") are ignored, so that a template
 * does not make every card a twin of every other one.
 */
class TwinFinder {
	public const MAX_CORE = 40;
	public const MAX_GROUP = 4;
	/* a bigram shared by more cards than this says nothing and is not followed */
	private const MAX_POSTING = 400;

	private const ARTICLES = '/^(?:(?:der|die|das|ein|eine|the|an|a|il|lo|la|le|gli|un|uno|una|el|los|las|les) |(?:l|un)\')(?=\S)/u';

	/** Lower case, no markdown, no punctuation; accents stay (they are what tells two words apart). */
	public static function normalize(string $s): string {
		$s = preg_replace('/!?\[([^\]]*)\]\([^)]*\)/u', '$1', $s) ?? $s;
		$s = mb_strtolower($s, 'UTF-8');
		$s = preg_replace('/[^\p{L}\p{M}\p{N}\' ]+/u', ' ', str_replace(['’', "\n", "\t"], ["'", ' ', ' '], $s)) ?? $s;
		return trim(preg_replace('/ {2,}/u', ' ', $s) ?? $s);
	}

	/** Question and answer as a learner reads them; a cloze asks for what is in its gaps. */
	public static function faces(string $front, string $back): array {
		if (preg_match_all('/\{\{c\d+::(.*?)(?:::.*?)?\}\}/su', $front, $m) > 0) {
			return [preg_replace('/\{\{c\d+::.*?\}\}/su', '[…]', $front) ?? $front, implode(', ', $m[1])];
		}
		return [$front, $back];
	}

	/**
	 * Alikeness of two short strings between 0 and 1, or null when nobody would mix them up.
	 */
	public static function alike(string $a, string $b): ?float {
		if ($a === $b) {
			return null;
		}
		$x = mb_str_split($a, 1, 'UTF-8');
		$y = mb_str_split($b, 1, 'UTF-8');
		$short = min(count($x), count($y));
		$long = max(count($x), count($y));
		if ($short < 3 || $long - $short > 3) {
			return null;
		}
		$d = self::distance($x, $y);
		$sim = 1 - $d / $long;
		$na = preg_replace('/\D+/', '', $a) ?? '';
		$nb = preg_replace('/\D+/', '', $b) ?? '';
		if ($na !== '' || $nb !== '') {
			/* numbers: same wording around them, same length, one digit off or two swapped */
			$same = preg_replace('/\d+/', '#', $a) === preg_replace('/\d+/', '#', $b);
			return $same && strlen($na) >= 3 && strlen($na) === strlen($nb) && $d === 1 ? $sim : null;
		}
		$head = $x[0] === $y[0] && $x[1] === $y[1];
		$tail = array_slice($x, -3) === array_slice($y, -3);
		$ok = match (true) {
			$long <= 4 => $d === 1 && ($x[0] === $y[0] || $x[$short - 1] === $y[$short - 1]),
			$long <= 5 => $d === 1,
			$long <= 8 => $d === 1 || ($d === 2 && $sim >= 0.66 && ($head || $tail)),
			default => $d <= 2 || ($d === 3 && $sim >= 0.75),
		};
		return $ok ? $sim : null;
	}

	/** Optimal string alignment distance (a swap of two neighbours counts once). */
	private static function distance(array $a, array $b): int {
		$n = count($a);
		$m = count($b);
		$prev2 = [];
		$prev = range(0, $m);
		for ($i = 1; $i <= $n; $i++) {
			$cur = [$i];
			for ($j = 1; $j <= $m; $j++) {
				$cost = $a[$i - 1] === $b[$j - 1] ? 0 : 1;
				$v = min($prev[$j] + 1, $cur[$j - 1] + 1, $prev[$j - 1] + $cost);
				if ($i > 1 && $j > 1 && $a[$i - 1] === $b[$j - 2] && $a[$i - 2] === $b[$j - 1]) {
					$v = min($v, $prev2[$j - 2] + 1);
				}
				$cur[$j] = $v;
			}
			$prev2 = $prev;
			$prev = $cur;
		}
		return $prev[$m];
	}

	/**
	 * Look-alike pairs inside one deck.
	 * @param array<int,array{id:int,front:string,back:string}> $cards
	 * @return array<int,array{a:int,b:int,side:string,sim:float}> a, b are card ids
	 */
	public static function pairs(array $cards): array {
		$ids = [];
		$full = ['q' => [], 'a' => []];
		foreach ($cards as $c) {
			[$q, $a] = self::faces((string)$c['front'], (string)$c['back']);
			$ids[] = (int)$c['id'];
			$full['q'][] = self::normalize($q);
			$full['a'][] = self::normalize($a);
		}
		$pairs = [];
		foreach (['a', 'q'] as $side) {
			$cores = self::cores($full[$side]);
			$index = [];
			$grams = [];
			foreach ($cores as $i => $core) {
				$mine = self::grams($core);
				$grams[$i] = count($mine);
				$shared = [];
				$skipped = 0;
				foreach ($mine as $g) {
					$list = $index[$g] ?? [];
					if (count($list) > self::MAX_POSTING) {
						$skipped++;
						continue;
					}
					foreach ($list as $j) {
						$shared[$j] = ($shared[$j] ?? 0) + 1;
					}
					$index[$g][] = $i;
				}
				$len = mb_strlen($core, 'UTF-8');
				foreach ($shared as $j => $n) {
					$other = $cores[$j];
					$max = max($len, mb_strlen($other, 'UTF-8'));
					$need = $max <= 4 ? 1 : max(2, max($grams[$i], $grams[$j]) - 6 - $skipped);
					if ($n < $need) {
						continue;
					}
					$key = $j . '-' . $i;
					/* the same question is a duplicate and the same answer nothing to tell apart */
					if (isset($pairs[$key]) || $full['q'][$i] === $full['q'][$j] || $full['a'][$i] === $full['a'][$j]) {
						continue;
					}
					$sim = self::alike($other, $core);
					if ($sim !== null) {
						$pairs[$key] = ['a' => $ids[$j], 'b' => $ids[$i], 'side' => $side, 'sim' => round($sim, 3), 'ka' => $other, 'kb' => $core];
					}
				}
			}
		}
		return array_values($pairs);
	}

	/**
	 * What is left of each string without the words many cards share. Long or empty rests give no core.
	 * @param string[] $strings
	 * @return array<int,string>
	 */
	private static function cores(array $strings): array {
		$count = [];
		foreach ($strings as $s) {
			foreach (array_unique(explode(' ', $s)) as $w) {
				$count[$w] = ($count[$w] ?? 0) + 1;
			}
		}
		$limit = max(4, (int)ceil(count($strings) * 0.2));
		$out = [];
		foreach ($strings as $i => $s) {
			$rest = implode(' ', array_filter(explode(' ', $s), static fn (string $w): bool => $w !== '' && ($count[$w] < $limit || preg_match('/\d/', $w) === 1)));
			$rest = preg_replace(self::ARTICLES, '', $rest) ?? $rest;
			if ($rest !== '' && mb_strlen($rest, 'UTF-8') <= self::MAX_CORE && substr_count($rest, ' ') < 5) {
				$out[$i] = $rest;
			}
		}
		return $out;
	}

	/** @return string[] distinct character pairs, the ends marked */
	private static function grams(string $s): array {
		$c = mb_str_split(' ' . $s . ' ', 1, 'UTF-8');
		$out = [];
		for ($i = 0, $n = count($c) - 1; $i < $n; $i++) {
			$out[$c[$i] . $c[$i + 1]] = true;
		}
		return array_map('strval', array_keys($out));
	}

	/**
	 * Joins pairs into small families, the hottest pair first; a family never exceeds MAX_GROUP cards
	 * and never holds two cards with the same question or answer (a duel could not tell them apart).
	 * @param array<int,array{a:int,b:int,heat:float}> $pairs
	 * @param array<int,string[]> $faces card id => [normalized question, normalized answer]
	 * @return array<int,array{cards:int[],pairs:array}>
	 */
	public static function group(array $pairs, array $faces): array {
		usort($pairs, static fn (array $x, array $y): int => [$y['heat'], $x['a'], $x['b']] <=> [$x['heat'], $y['a'], $y['b']]);
		$of = [];
		$groups = [];
		$next = 0;
		foreach ($pairs as $p) {
			$ga = $of[$p['a']] ?? null;
			$gb = $of[$p['b']] ?? null;
			if ($ga !== null && $ga === $gb) {
				$groups[$ga]['pairs'][] = $p;
				continue;
			}
			$left = $ga === null ? [$p['a']] : $groups[$ga]['cards'];
			$right = $gb === null ? [$p['b']] : $groups[$gb]['cards'];
			$all = array_merge($left, $right);
			if (count($all) > self::MAX_GROUP
				|| count(array_unique(array_map(static fn (int $id): string => $faces[$id][0], $all))) < count($all)
				|| count(array_unique(array_map(static fn (int $id): string => $faces[$id][1], $all))) < count($all)) {
				continue;
			}
			$g = $ga ?? $gb ?? $next++;
			$merged = array_merge($ga === null ? [] : $groups[$ga]['pairs'], $gb === null ? [] : $groups[$gb]['pairs'], [$p]);
			if ($ga !== null && $gb !== null) {
				unset($groups[$gb]);
			}
			$groups[$g] = ['cards' => $all, 'pairs' => $merged];
			foreach ($all as $id) {
				$of[$id] = $g;
			}
		}
		return array_values($groups);
	}
}
