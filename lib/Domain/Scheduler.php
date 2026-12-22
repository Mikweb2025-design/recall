<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Builds the daily review queue: due cards first, then new cards, with a configurable
 * new/due ratio. Pure functions over already-loaded rows.
 */
class Scheduler {
	public const DEFAULT_NEW_PER_DAY = 20;
	public const MAX_QUEUE = 200;

	/**
	 * @param array<int, array{id:int,dueAt:int,phase:int}> $due  cards with a state that is due
	 * @param array<int, array{id:int}>                      $new  cards without a state
	 * @param array{newPerDay?:int,dueRatio?:float,limit?:int} $options
	 * @return int[] card ids in review order
	 */
	public function queue(array $due, array $new, int $now, array $options = []): array {
		$newPerDay = max(0, (int)($options['newPerDay'] ?? self::DEFAULT_NEW_PER_DAY));
		$ratio = (float)($options['dueRatio'] ?? 0.6);
		$ratio = min(1.0, max(0.0, $ratio));
		$limit = max(1, min(self::MAX_QUEUE, (int)($options['limit'] ?? self::MAX_QUEUE)));

		$due = array_values(array_filter($due, static fn (array $c): bool => (int)($c['dueAt'] ?? 0) <= $now && empty($c['suspended'])));
		usort($due, static fn (array $a, array $b): int => ((int)$a['dueAt'] <=> (int)$b['dueAt']) ?: ((int)$a['id'] <=> (int)$b['id']));
		$new = array_values(array_filter($new, static fn (array $c): bool => empty($c['suspended'])));
		usort($new, static fn (array $a, array $b): int => (int)$a['id'] <=> (int)$b['id']);
		if (count($new) > $newPerDay) {
			$new = array_slice($new, 0, $newPerDay);
		}

		$out = [];
		$di = 0;
		$ni = 0;
		$dueCount = count($due);
		$newCount = count($new);
		if ($dueCount === 0) {
			$ratio = 0.0;
		}
		if ($newCount === 0) {
			$ratio = 1.0;
		}
		while (count($out) < $limit && ($di < $dueCount || $ni < $newCount)) {
			$dueAvailable = $di < $dueCount;
			$newAvailable = $ni < $newCount;
			// Keep the running share of due cards at or below the requested ratio.
			// e.g. 0.6 yields three due cards for every two new cards.
			$wantDue = $dueAvailable && (!$newAvailable || $di < $ratio * ($di + $ni + 1));
			if ($wantDue) {
				$out[] = (int)$due[$di++]['id'];
			} elseif ($newAvailable) {
				$out[] = (int)$new[$ni++]['id'];
			} elseif ($dueAvailable) {
				$out[] = (int)$due[$di++]['id'];
			}
		}
		return $out;
	}

	/**
	 * "Water the garden": due cards only, the most forgotten first.
	 *
	 * @param array<int, array{id:int,dueAt:int,stability:float,lastReview:?int}> $due
	 * @return int[] card ids in review order
	 */
	public function wilted(array $due, int $now, ?Fsrs $fsrs = null): array {
		$fsrs ??= new Fsrs();
		$rows = [];
		foreach ($due as $c) {
			$last = $c['lastReview'] ?? null;
			if ((int)$c['dueAt'] > $now || !empty($c['suspended']) || $last === null) {
				continue; /* without a review there is nothing to forget: that is a seed, not a thirsty plant */
			}
			$rows[] = [
				'id' => (int)$c['id'],
				'dueAt' => (int)$c['dueAt'],
				'r' => $fsrs->retrievability(($now - (int)$last) / 86400, (float)$c['stability']),
			];
		}
		usort($rows, static fn (array $a, array $b): int => ($a['r'] <=> $b['r']) ?: ($a['dueAt'] <=> $b['dueAt']) ?: ($a['id'] <=> $b['id']));
		return array_column($rows, 'id');
	}

	/**
	 * Counts for the "today" widget.
	 *
	 * @return array{due:int,new:int,done:int}
	 */
	public function counts(array $due, array $new, int $done, array $options = []): array {
		$newPerDay = max(0, (int)($options['newPerDay'] ?? self::DEFAULT_NEW_PER_DAY));
		return [
			'due' => count($due),
			'new' => min(count($new), $newPerDay),
			'done' => $done,
		];
	}
}
