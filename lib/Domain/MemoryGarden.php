<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Memory Garden: every card of a deck is a plant whose shape follows its FSRS state.
 *
 * Pure numbers, no words and no drawing. For each plant the browser gets the real state
 * (stability, last review, lapses, due date) and, for the "tend it every day" mode, the
 * reviews that lie ahead in the next 90 days. Those are simulated with the same rules as
 * Exam Runway: every due card is reviewed on time and answered "Good", new cards start at
 * the learner's own daily pace. The outlook holds the expected number of remembered cards
 * for every day in both modes: the sum of the retrievabilities, with unseen cards as zero.
 */
class MemoryGarden {
	/** Days the slider reaches. */
	public const HORIZON = 90;
	/** Plants drawn per garden; a larger deck shows its first cards and says so. */
	public const MAX_PLANTS = 3000;
	/** Safety net against endless learning steps in one trajectory. */
	private const MAX_STEPS = 2000;

	/**
	 * @param list<array{id:int,front:string}> $cards cards in deck order
	 * @param array<int,array{stability:float,difficulty:float,reps:int,lapses:int,phase:int,lastReview:?int,dueAt:int,suspended:bool}> $states
	 *        the learner's own states, keyed by card id
	 * @return array{plants:list<array>,seeds:int,paused:int,outlook:array{stop:list<float>,tend:list<float>,reviews:list<int>}}
	 */
	public static function grow(array $cards, array $states, int $now, int $newPerDay, ?Fsrs $fsrs = null): array {
		$fsrs ??= new Fsrs();
		$newPerDay = max(0, $newPerDay);
		$plants = [];
		$seeds = 0;
		$paused = 0;
		foreach ($cards as $card) {
			$id = (int)$card['id'];
			$state = $states[$id] ?? null;
			if ($state !== null && !empty($state['suspended'])) {
				$paused++;
				continue;
			}
			$isSeed = self::isSeed($state);
			$startAt = null;
			if ($isSeed) {
				$startAt = $newPerDay > 0 ? $now + intdiv($seeds, $newPerDay) * 86400 : null;
				$seeds++;
			}
			$plants[] = [
				'id' => $id,
				'front' => (string)$card['front'],
				'seed' => $isSeed,
				'stability' => $isSeed ? 0.0 : round((float)$state['stability'], 3),
				'age' => $isSeed ? 0.0 : round(max(0, $now - (int)$state['lastReview']) / 86400, 4),
				'dueAt' => $isSeed ? null : (int)$state['dueAt'],
				'lapses' => $isSeed ? 0 : (int)$state['lapses'],
				'reps' => $isSeed ? 0 : (int)$state['reps'],
				'plan' => $isSeed && $startAt === null ? [] : self::plan($isSeed ? null : $state, $startAt ?? $now, $now, $fsrs),
			];
		}
		return ['plants' => $plants, 'seeds' => $seeds, 'paused' => $paused, 'outlook' => self::outlook($plants, $fsrs)];
	}

	/** A card without a real review yet; "paused, then resumed" leaves an empty state behind. */
	public static function isSeed(?array $state): bool {
		return $state === null || (int)($state['reps'] ?? 0) <= 0
			|| ($state['lastReview'] ?? null) === null || (float)($state['stability'] ?? 0) <= 0.0;
	}

	/**
	 * Future reviews of one card when every due date is kept and answered "Good".
	 * One entry per slider day that changes the plant: [day it shows from, moment in days from now, stability, reviews].
	 *
	 * @return list<array{0:int,1:float,2:float,3:int}>
	 */
	public static function plan(?array $state, int $startAt, int $now, ?Fsrs $fsrs = null): array {
		$fsrs ??= new Fsrs();
		$current = $state ?? ['stability' => 0.0, 'difficulty' => 0.0, 'reps' => 0, 'lapses' => 0, 'phase' => Fsrs::PHASE_NEW, 'lastReview' => null];
		$at = max($now, $startAt, $state === null ? 0 : (int)($state['dueAt'] ?? 0));
		$end = $now + self::HORIZON * 86400;
		$byDay = [];
		for ($i = 0; $i < self::MAX_STEPS && $at < $end; $i++) {
			$current = $fsrs->review($current, Fsrs::GOOD, $at);
			$day = intdiv($at - $now, 86400) + 1;
			$byDay[$day] = [$day, round(($at - $now) / 86400, 4), round($current['stability'], 3), ($byDay[$day][3] ?? 0) + 1];
			$at += max(60, $current['interval']);
		}
		return array_values($byDay);
	}

	/**
	 * Expected remembered cards for day 0..HORIZON, and the reviews behind the second mode
	 * (reviews[d] = reviews between day d-1 and day d).
	 *
	 * @return array{stop:list<float>,tend:list<float>,reviews:list<int>}
	 */
	private static function outlook(array $plants, Fsrs $fsrs): array {
		$days = self::HORIZON + 1;
		$stop = array_fill(0, $days, 0.0);
		$tend = array_fill(0, $days, 0.0);
		$reviews = array_fill(0, $days, 0);
		foreach ($plants as $p) {
			$stability = $p['stability'];
			$last = -$p['age'];
			$next = 0;
			$plan = $p['plan'];
			$count = count($plan);
			for ($d = 0; $d < $days; $d++) {
				if (!$p['seed']) {
					$stop[$d] += $fsrs->retrievability($d + $p['age'], $p['stability']);
				}
				if ($next < $count && $plan[$next][0] === $d) {
					$last = $plan[$next][1];
					$stability = $plan[$next][2];
					$reviews[$d] += $plan[$next][3];
					$next++;
				}
				$tend[$d] += $fsrs->retrievability($d - $last, $stability);
			}
		}
		$round = static fn (float $v): float => round($v, 2);
		return ['stop' => array_map($round, $stop), 'tend' => array_map($round, $tend), 'reviews' => $reviews];
	}
}
