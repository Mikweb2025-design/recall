<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Exam Runway ("Pista d'esame"): a backward plan from a target date.
 *
 * Pure simulation over the learner's card states. For a given daily number of
 * new cards it plays the days forwards: every morning the new cards for that
 * day are introduced, then everything due is reviewed as "Good" (grade 3) with
 * the real FSRS-6 model, so future due dates and stability grow exactly like in
 * a review session. On the target morning it answers three questions:
 *   1. What share of the deck would I still remember (mean retrievability)?
 *   2. How many reviews (and minutes) does the plan cost, and where is the peak day?
 *   3. What is the smallest daily pace that finishes the deck and reaches the
 *      desired retention on the target date?
 * Contracts: keys and numbers only; the browser words everything.
 */
class ExamRunway {
	public const MAX_DAYS = 366;
	/** Assumed seconds per review when translating the plan into minutes. */
	public const SECONDS_PER_REVIEW = 9;

	/**
	 * @param list<array{stability:float,difficulty:float,reps:int,lapses:int,phase:int,lastReview:?int,dueAt:int}> $states
	 *        current FSRS states of the learner in this deck (suspended already removed)
	 * @param int $totalCards every card of the deck, learned and new together
	 * @param int $now        simulation start (unix)
	 * @param int $targetTs   target morning (unix), evaluated at this instant
	 * @return array{status:string,...}
	 */
	public static function plan(array $states, int $totalCards, int $now, int $targetTs, float $targetRetention = 0.9, ?Fsrs $fsrs = null): array {
		$fsrs ??= new Fsrs();
		$targetRetention = max(0.5, min(0.99, $targetRetention));
		if ($totalCards <= 0) {
			return ['status' => 'nodata', 'daysLeft' => 0, 'totalCards' => 0, 'learned' => 0, 'newCards' => 0];
		}
		if ($targetTs <= $now || $targetTs - $now > self::MAX_DAYS * 86400) {
			return ['status' => 'invalid', 'daysLeft' => 0, 'totalCards' => $totalCards, 'learned' => count($states), 'newCards' => max(0, $totalCards - count($states))];
		}

		$pool = [];
		foreach ($states as $s) {
			$pool[] = [
				'stability' => (float)($s['stability'] ?? 0.0),
				'difficulty' => (float)($s['difficulty'] ?? 0.0),
				'reps' => (int)($s['reps'] ?? 0),
				'lapses' => (int)($s['lapses'] ?? 0),
				'phase' => (int)($s['phase'] ?? Fsrs::PHASE_NEW),
				'lastReview' => isset($s['lastReview']) && $s['lastReview'] !== null ? (int)$s['lastReview'] : null,
				'dueAt' => (int)($s['dueAt'] ?? $now),
			];
		}
		$newCards = max(0, $totalCards - count($pool));
		$day0 = (int)gmmktime(0, 0, 0, (int)gmdate('n', $now), (int)gmdate('j', $now), (int)gmdate('Y', $now));
		$daysLeft = (int)ceil(($targetTs - $now) / 86400);

		// What happens if nothing is reviewed at all: pure decay of the learned cards.
		$doNothing = 0.0;
		foreach ($pool as $s) {
			$elapsed = $s['lastReview'] === null ? 0.0 : max(0.0, ($targetTs - $s['lastReview']) / 86400.0);
			$doNothing += $fsrs->retrievability($elapsed, $s['stability']);
		}
		$doNothingRetention = $totalCards > 0 ? round($doNothing / $totalCards, 4) : 0.0;

		// Full days on which new cards can still be introduced (not the exam morning).
		$fullDays = 0;
		for ($t = $day0; $t + 86400 <= $targetTs; $t += 86400) {
			$fullDays++;
		}
		$minNew = $newCards === 0 ? 0 : (int)ceil($newCards / max(1, $fullDays));

		$best = null;
		$pace = $minNew;
		for ($i = 0; $i < 16; $i++) {
			$sim = self::simulate($pool, $newCards, $now, $day0, $targetTs, $pace, $fsrs);
			if ($best === null || $sim['retention'] > $best['retention']) {
				$best = $sim;
			}
			if ($sim['coverage'] >= 1.0 && $sim['retention'] >= $targetRetention) {
				$best = $sim;
				break;
			}
			if ($pace >= $newCards) {
				break;
			}
			$pace = $pace === 0 ? 1 : min($newCards, max($pace + 1, (int)ceil($pace * 1.4)));
		}

		$verdict = 'unrealistic';
		if ($best['retention'] >= $targetRetention && $best['coverage'] >= 1.0) {
			$verdict = 'ready';
		} elseif ($best['retention'] >= $targetRetention - 0.05 && $best['coverage'] >= 1.0) {
			$verdict = 'tight';
		}

		return [
			'status' => 'ok',
			'daysLeft' => $daysLeft,
			'totalCards' => $totalCards,
			'learned' => count($pool),
			'newCards' => $newCards,
			'targetRetention' => round($targetRetention, 4),
			'doNothingRetention' => $doNothingRetention,
			'verdict' => $verdict,
			'recommendedNewPerDay' => $best['newPerDay'],
			'retention' => $best['retention'],
			'coverage' => $best['coverage'],
			'totalReviews' => $best['totalReviews'],
			'minutes' => $best['minutes'],
			'peakReviews' => $best['peakReviews'],
			'peakDay' => $best['peakDay'],
			'finishedDay' => $best['finishedDay'],
			'days' => $best['days'],
		];
	}

	/**
	 * Plays one pace forwards. Reviews are simulated as grade "Good".
	 *
	 * @param list<array> $pool normalized states (not modified)
	 * @return array{newPerDay:int,retention:float,coverage:float,totalReviews:int,minutes:int,peakReviews:int,peakDay:?string,finishedDay:?string,days:list<array{day:string,reviews:int,retention:float,coverage:float}>}
	 */
	private static function simulate(array $pool, int $newCards, int $now, int $day0, int $targetTs, int $newPerDay, Fsrs $fsrs): array {
		$totalAll = count($pool) + $newCards;
		$pending = $newCards;
		$days = [];
		$totalReviews = 0;
		$peakReviews = 0;
		$peakDay = null;
		$finishedDay = $newCards === 0 ? gmdate('Y-m-d', $now) : null;

		for ($dayStart = $day0; $dayStart < $targetTs; $dayStart += 86400) {
			$dayEnd = min($dayStart + 86400, $targetTs);
			$cursor = max($dayStart, $now);
			$reviews = 0;

			if ($dayStart + 86400 <= $targetTs && $pending > 0 && $newPerDay > 0) {
				$take = min($newPerDay, $pending);
				for ($k = 0; $k < $take; $k++) {
					$pool[] = ['stability' => 0.0, 'difficulty' => 0.0, 'reps' => 0, 'lapses' => 0, 'phase' => Fsrs::PHASE_NEW, 'lastReview' => null, 'dueAt' => $cursor];
				}
				$pending -= $take;
				if ($pending === 0) {
					$finishedDay = gmdate('Y-m-d', $dayStart);
				}
			}

			// Review everything due today, repeatedly: a card reviewed in the
			// morning can fall due again in a learning step the same day.
			for ($round = 0; $round < 60; $round++) {
				$dueIndex = [];
				foreach ($pool as $i => $s) {
					if ($s['dueAt'] <= $dayEnd) {
						$dueIndex[] = $i;
					}
				}
				if ($dueIndex === []) {
					break;
				}
				foreach ($dueIndex as $i) {
					$at = max($cursor, min($pool[$i]['dueAt'], $dayEnd));
					$state = $pool[$i];
					$state['lastReview'] = $state['lastReview'] ?? $at;
					$res = $fsrs->review($state, Fsrs::GOOD, $at);
					$pool[$i] = [
						'stability' => $res['stability'],
						'difficulty' => $res['difficulty'],
						'reps' => $res['reps'],
						'lapses' => $res['lapses'],
						'phase' => $res['phase'],
						'lastReview' => $res['lastReview'],
						'dueAt' => $at + $res['interval'],
					];
					$reviews++;
				}
			}

			$totalReviews += $reviews;
			if ($reviews > $peakReviews) {
				$peakReviews = $reviews;
				$peakDay = gmdate('Y-m-d', $dayStart);
			}
			$days[] = [
				'day' => gmdate('Y-m-d', $dayStart),
				'reviews' => $reviews,
				'retention' => $totalAll > 0 ? round(self::memorySum($pool, $dayEnd, $fsrs) / $totalAll, 4) : 0.0,
				'coverage' => $totalAll > 0 ? round(count($pool) / $totalAll, 4) : 0.0,
			];
		}

		$coverage = $totalAll > 0 ? round(count($pool) / $totalAll, 4) : 0.0;
		if ($days !== []) {
			$last = count($days) - 1;
			$days[$last]['retention'] = $totalAll > 0 ? round(self::memorySum($pool, $targetTs, $fsrs) / $totalAll, 4) : 0.0;
		}

		return [
			'newPerDay' => $newPerDay,
			'retention' => $totalAll > 0 ? round(self::memorySum($pool, $targetTs, $fsrs) / $totalAll, 4) : 0.0,
			'coverage' => $coverage,
			'totalReviews' => $totalReviews,
			'minutes' => (int)round($totalReviews * self::SECONDS_PER_REVIEW / 60),
			'peakReviews' => $peakReviews,
			'peakDay' => $peakDay,
			'finishedDay' => $finishedDay,
			'days' => $days,
		];
	}

	/** Sum of retrievabilities over the introduced cards at an instant (divide by the deck size for the share remembered). */
	private static function memorySum(array $pool, int $at, Fsrs $fsrs): float {
		$sum = 0.0;
		foreach ($pool as $s) {
			$elapsed = $s['lastReview'] === null ? 0.0 : max(0.0, ($at - $s['lastReview']) / 86400.0);
			$sum += $fsrs->retrievability($elapsed, $s['stability']);
		}
		return $sum;
	}
}
