<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Blank Page: what a learner may write from memory. Prepares, for every card of one deck, the short
 * terms that show it was recalled and the chance FSRS gives for it. The written text itself is matched
 * in the browser and never reaches the server. Pure PHP, deterministic.
 */
class BlankPage {
	/** A term carried by more cards than this ("yes", "true", an article) proves nothing about one card. */
	public const MAX_SHARED = 3;
	public const MAX_TERMS = 8;

	/**
	 * @param array<int,array<string,mixed>> $cards rows with id, front, back, in deck order
	 * @param array<int,array<string,mixed>> $states the learner's states keyed by card id
	 * @return array<int,array{id:int,q:string,a:string,terms:array<int,string[]>,recall:?float,lapses:int}>
	 *         suspended cards are left out
	 */
	public static function build(array $cards, array $states, int $now): array {
		$fsrs = new Fsrs();
		$out = [];
		$carriers = [];
		foreach ($cards as $c) {
			$id = (int)$c['id'];
			$s = $states[$id] ?? null;
			if (!empty($s['suspended'])) {
				continue;
			}
			$seen = $s !== null && (int)($s['last_review'] ?? 0) > 0;
			$r = $seen ? $fsrs->retrievability(max(0, $now - (int)$s['last_review']) / 86400, (float)$s['stability']) : null;
			$front = (string)$c['front'];
			$terms = array_slice(ReadingLens::terms($front, (string)$c['back']), 0, self::MAX_TERMS);
			foreach ($terms as $words) {
				$k = implode(' ', $words);
				$carriers[$k] = ($carriers[$k] ?? 0) + 1;
			}
			[$q, $a] = self::faces($front, (string)$c['back']);
			$out[] = [
				'id' => $id,
				'q' => Text::truncate($q, 400),
				'a' => Text::truncate($a, 400),
				'terms' => $terms,
				'recall' => $r === null ? null : round($r, 3),
				'lapses' => $seen ? (int)($s['lapses'] ?? 0) : 0,
			];
		}
		foreach ($out as &$card) {
			$card['terms'] = array_values(array_filter(
				$card['terms'],
				static fn (array $w): bool => $carriers[implode(' ', $w)] <= self::MAX_SHARED,
			));
		}
		unset($card);
		return $out;
	}

	/** @return array{string,string} question and answer as plain text; cloze gaps stay gaps */
	private static function faces(string $front, string $back): array {
		if (str_contains($front, '{{c')) {
			$q = preg_replace('/\{\{c\d+::.*?\}\}/su', '[…]', $front) ?? $front;
			return [trim(ReadingLens::reveal($q)), trim(ReadingLens::reveal($front) . "\n" . ReadingLens::reveal($back))];
		}
		return [trim(ReadingLens::reveal($front)), trim(ReadingLens::reveal($back))];
	}
}
