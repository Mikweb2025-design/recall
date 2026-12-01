<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/** Mastery and progress maths: rings, streaks, heatmap, forecast. */
class Mastery {
	/**
	 * A card is mastered when its stability keeps it above 90% for at least 21 days.
	 * Returns 0..1 for a single card.
	 */
	public static function card(float $stability, int $phase): float {
		if ($phase === Fsrs::PHASE_NEW) {
			return 0.0;
		}
		if ($phase === Fsrs::PHASE_LEARNING || $phase === Fsrs::PHASE_RELEARNING) {
			return 0.25;
		}
		return min(0.75, max(0.0, ($stability - 1.0) / 20.0));
	}

	/**
	 * Share of mastered cards, weighted so that "reviewing" cards count partially.
	 * @param array<int, array{stability:float,phase:int}> $states
	 */
	public static function deck(array $states, int $totalCards): float {
		if ($totalCards <= 0) {
			return 0.0;
		}
		$sum = 0.0;
		foreach ($states as $s) {
			$sum += self::card((float)($s['stability'] ?? 0.0), (int)($s['phase'] ?? 0));
		}
		// cards without a state count as zero; cap at 1
		return min(1.0, $sum / $totalCards);
	}

	/** Consecutive days with at least one review, ending today or yesterday. */
	public static function streak(array $days, string $today): int {
		$set = array_fill_keys($days, true);
		$cursor = new \DateTimeImmutable($today . ' 12:00:00', new \DateTimeZone('UTC'));
		if (!isset($set[$cursor->format('Y-m-d')])) {
			$cursor = $cursor->modify('-1 day');
			if (!isset($set[$cursor->format('Y-m-d')])) {
				return 0;
			}
		}
		$streak = 0;
		while (isset($set[$cursor->format('Y-m-d')])) {
			$streak++;
			$cursor = $cursor->modify('-1 day');
			if ($streak > 3650) {
				break;
			}
		}
		return $streak;
	}

	/** Longest streak in the given list of days. */
	public static function longestStreak(array $days): int {
		$sorted = array_values(array_unique($days));
		sort($sorted);
		$best = 0;
		$run = 0;
		$prev = null;
		foreach ($sorted as $day) {
			$ts = strtotime($day . ' 12:00:00 UTC');
			if ($ts === false) {
				continue;
			}
			if ($prev !== null && $ts - $prev === 86400) {
				$run++;
			} else {
				$run = 1;
			}
			$best = max($best, $run);
			$prev = $ts;
		}
		return $best;
	}

	/**
	 * Forecast of reviews per day for the next $days days from the due dates.
	 * @param int[] $dueAt unix timestamps
	 * @return array<string,int>
	 */
	public static function forecast(array $dueAt, int $now, int $days = 30): array {
		$out = [];
		$start = new \DateTimeImmutable('@' . $now);
		$start = $start->setTimezone(new \DateTimeZone('UTC'))->setTime(0, 0);
		for ($i = 0; $i < $days; $i++) {
			$out[$start->modify("+{$i} days")->format('Y-m-d')] = 0;
		}
		$end = $start->modify("+{$days} days")->getTimestamp();
		foreach ($dueAt as $ts) {
			$ts = (int)$ts;
			if ($ts < $start->getTimestamp() || $ts >= $end) {
				continue;
			}
			$d = (new \DateTimeImmutable('@' . $ts))->setTimezone(new \DateTimeZone('UTC'))->format('Y-m-d');
			$out[$d] = ($out[$d] ?? 0) + 1;
		}
		return $out;
	}

	/** Retention: share of ratings >= 2 (not "Again"). */
	public static function retention(int $reviews, int $correct): float {
		if ($reviews <= 0) {
			return 0.0;
		}
		return round($correct / $reviews, 3);
	}
}
