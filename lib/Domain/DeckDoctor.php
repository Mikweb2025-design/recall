<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Deck Doctor ("Deck-Arzt" / "Dottore del mazzo"): a local check-up of one deck.
 *
 * Pure analysis over the cards and the learner's own FSRS states. It finds:
 *   - leeches: cards that keep coming back (many lapses, or lapses on top of many reviews)
 *   - duplicates: cards with the same front (ignoring case and extra spaces)
 *   - giveaways: cards whose back repeats the front, so the answer is already visible
 *   - long fronts: questions longer than 280 characters that are hard to recall at a glance
 *   - unseen: cards the learner has not reviewed yet
 *   - suspended: cards currently paused
 * and condenses them into a 0..100 health score with a grade (great, good, fair, poor).
 * Keys and numbers only; the browser words everything. Nothing leaves the server.
 */
class DeckDoctor {
	public const LEECH_LAPSES = 4;
	public const LEECH_LAPSES_WITH_REPS = 3;
	public const LEECH_REPS = 8;
	public const LONG_FRONT = 280;
	public const SNIPPET = 120;
	public const LIMIT = 20;

	/**
	 * @param list<array{id:int|string,front:string,back:string,suspended?:bool|int}> $cards
	 * @param array<int|string,array{reps?:int,lapses?:int,phase?:int,suspended?:int|bool}> $states keyed by card id
	 * @return array<string,mixed>
	 */
	public static function diagnose(array $cards, array $states = [], int $now = 0): array {
		$total = count($cards);
		if ($total === 0) {
			return ['status' => 'nodata', 'total' => 0, 'active' => 0, 'unseen' => 0, 'suspended' => 0,
				'leeches' => [], 'leechCount' => 0, 'duplicates' => [], 'duplicateGroups' => 0, 'duplicateExtra' => 0,
				'giveaways' => [], 'giveawayCount' => 0, 'long' => [], 'longCount' => 0, 'score' => null, 'grade' => 'nodata'];
		}
		$leeches = [];
		$giveaways = [];
		$long = [];
		$byFront = [];
		$unseen = 0;
		$suspended = 0;
		$active = 0;
		foreach ($cards as $card) {
			$id = (int)($card['id'] ?? 0);
			$front = trim((string)($card['front'] ?? ''));
			$back = trim((string)($card['back'] ?? ''));
			$st = $states[$id] ?? $states[(string)$id] ?? null;
			$isSuspended = !empty($card['suspended']) || (is_array($st) && !empty($st['suspended']));
			if ($isSuspended) {
				$suspended++;
				continue;
			}
			$active++;
			$reps = is_array($st) ? (int)($st['reps'] ?? 0) : 0;
			$lapses = is_array($st) ? (int)($st['lapses'] ?? 0) : 0;
			if (!is_array($st) || $reps === 0) {
				$unseen++;
			}
			if ($lapses >= self::LEECH_LAPSES || ($lapses >= self::LEECH_LAPSES_WITH_REPS && $reps >= self::LEECH_REPS)) {
				$leeches[] = [
					'id' => $id,
					'front' => self::snippet($front),
					'lapses' => $lapses,
					'reps' => $reps,
					'difficulty' => is_array($st) ? round((float)($st['difficulty'] ?? 0.0), 2) : 0.0,
					'heavy' => $lapses >= 6,
				];
			}
			$key = self::norm($front);
			if ($key !== '') {
				$byFront[$key][] = ['id' => $id, 'front' => $front];
			}
			if ($key !== '' && self::norm($back) === $key) {
				$giveaways[] = ['id' => $id, 'front' => self::snippet($front)];
			}
			if (mb_strlen($front) > self::LONG_FRONT) {
				$long[] = ['id' => $id, 'front' => self::snippet($front), 'length' => mb_strlen($front)];
			}
		}

		$duplicateGroups = [];
		$duplicateExtra = 0;
		foreach ($byFront as $group) {
			if (count($group) < 2) {
				continue;
			}
			$duplicateExtra += count($group) - 1;
			$duplicateGroups[] = [
				'front' => self::snippet($group[0]['front']),
				'count' => count($group),
				'ids' => array_map(static fn (array $g): int => $g['id'], array_slice($group, 0, 20)),
			];
		}
		usort($duplicateGroups, static fn (array $a, array $b): int => $b['count'] <=> $a['count']);
		usort($leeches, static fn (array $a, array $b): int => $b['lapses'] <=> $a['lapses'] ?: $b['reps'] <=> $a['reps']);
		usort($long, static fn (array $a, array $b): int => $b['length'] <=> $a['length']);

		$leechCount = count($leeches);
		$giveawayCount = count($giveaways);
		$longCount = count($long);
		$den = max(1, $active);
		$penalty = 0.50 * ($leechCount / $den) + 0.20 * ($duplicateExtra / $den) + 0.10 * ($unseen / $den)
			+ 0.10 * ($giveawayCount / $den) + 0.10 * ($longCount / $den);
		$score = (int)round(max(0.0, min(100.0, 100.0 * (1.0 - $penalty))));
		$grade = $score >= 85 ? 'great' : ($score >= 70 ? 'good' : ($score >= 55 ? 'fair' : 'poor'));

		return [
			'status' => 'ok',
			'total' => $total,
			'active' => $active,
			'unseen' => $unseen,
			'suspended' => $suspended,
			'leeches' => array_slice($leeches, 0, self::LIMIT),
			'leechCount' => $leechCount,
			'duplicates' => array_slice($duplicateGroups, 0, self::LIMIT),
			'duplicateGroups' => count($duplicateGroups),
			'duplicateExtra' => $duplicateExtra,
			'giveaways' => array_slice($giveaways, 0, self::LIMIT),
			'giveawayCount' => $giveawayCount,
			'long' => array_slice($long, 0, self::LIMIT),
			'longCount' => $longCount,
			'score' => $score,
			'grade' => $grade,
		];
	}

	/** Lowercased, collapsed text for comparing fronts and backs. */
	public static function norm(string $text): string {
		$t = mb_strtolower(trim($text));
		$t = preg_replace('/\s+/u', ' ', $t) ?? $t;
		return trim($t, " \t\n\r\0\x0B.,;:!?");
	}

	private static function snippet(string $text): string {
		$t = preg_replace('/\s+/u', ' ', trim($text)) ?? trim($text);
		if (mb_strlen($t) <= self::SNIPPET) {
			return $t;
		}
		return mb_substr($t, 0, self::SNIPPET - 1) . '…';
	}
}
