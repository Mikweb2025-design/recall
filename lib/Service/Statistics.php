<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCA\Recall\Domain\Fsrs;
use OCA\Recall\Domain\Mastery;

/** Aggregates for the charts: heatmap, streak, forecast, teacher dashboard. */
class Statistics {
	public function __construct(
		private Store $store,
		private Access $access,
	) {
	}

	public function me(): array {
		$uid = $this->access->uid();
		$now = time();
		$daily = $this->store->daily($uid, 400);
		$byDay = [];
		$total = 0;
		$correct = 0;
		foreach ($daily as $d) {
			$byDay[$d['day']] = $d;
			$total += $d['reviews'];
			$correct += $d['correct'];
		}
		$days = array_keys($byDay);
		$month = [];
		foreach ($daily as $d) {
			$m = substr($d['day'], 0, 7);
			$month[$m] ??= ['month' => $m, 'reviews' => 0, 'correct' => 0, 'minutes' => 0];
			$month[$m]['reviews'] += $d['reviews'];
			$month[$m]['correct'] += $d['correct'];
			$month[$m]['minutes'] += $d['minutes'];
		}
		$decks = [];
		$forecastInput = [];
		foreach ($this->access->readableDeckIds() as $id) {
			$deck = $this->store->deck($id);
			if ($deck === null || $deck['deleted_at'] !== null) {
				continue;
			}
			$states = $this->store->statesForDeck($uid, $id);
			$totalCards = $this->store->cardCount($id);
			$decks[] = [
				'id' => $id,
				'title' => (string)$deck['title'],
				'color' => (string)$deck['color'],
				'cards' => $totalCards,
				'mastery' => round(Mastery::deck(array_values($states), $totalCards), 3),
				'learned' => count($states),
			];
			foreach ($states as $s) {
				$forecastInput[] = (int)$s['due_at'];
			}
		}
		usort($decks, static fn (array $a, array $b): int => $b['cards'] <=> $a['cards']);
		$minutes = (int)array_sum(array_column($daily, 'minutes'));
		return [
			'days' => array_values($byDay),
			// aliases used by the charts module
			'heatmap' => array_map(static fn (array $d): array => ['day' => $d['day'], 'reviews' => $d['reviews']], array_values($byDay)),
			'months' => array_values($month),
			'streak' => ['current' => Mastery::streak($days, gmdate('Y-m-d', $now)), 'longest' => Mastery::longestStreak($days)],
			'streakDays' => Mastery::streak($days, gmdate('Y-m-d', $now)),
			'longestStreak' => Mastery::longestStreak($days),
			'total' => $total,
			'totals' => ['reviews' => $total, 'correct' => $correct, 'minutes' => $minutes, 'days' => count($byDay)],
			'retention' => Mastery::retention($total, $correct),
			'minutes' => $minutes,
			'forecast' => Mastery::forecast($forecastInput, $now, 30),
			'decks' => $decks,
			'today' => gmdate('Y-m-d', $now),
		];
	}

	public function deck(int $deckId): array {
		if (!$this->access->canRead($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		$uid = $this->access->uid();
		$from = time() - 30 * 86400;
		$reviews = $this->store->reviewsForDeckSince($uid, $deckId, $from);
		$byDay = [];
		$correct = 0;
		$byRating = [1 => 0, 2 => 0, 3 => 0, 4 => 0];
		$byCard = [];
		foreach ($reviews as $r) {
			$day = gmdate('Y-m-d', (int)$r['reviewed_at']);
			$byDay[$day] ??= ['day' => $day, 'reviews' => 0, 'correct' => 0];
			$byDay[$day]['reviews']++;
			$rating = (int)$r['rating'];
			$byRating[$rating] = ($byRating[$rating] ?? 0) + 1;
			if ($rating >= 2) {
				$correct++;
				$byDay[$day]['correct']++;
			}
			$cardId = (int)$r['card_id'];
			$byCard[$cardId] ??= ['reviews' => 0, 'again' => 0];
			$byCard[$cardId]['reviews']++;
			if ($rating === 1) {
				$byCard[$cardId]['again']++;
			}
		}
		ksort($byDay);
		$states = $this->store->statesForDeck($uid, $deckId);
		$total = $this->store->cardCount($deckId);
		$phases = [0 => 0, 1 => 0, 2 => 0, 3 => 0];
		$forecastInput = [];
		foreach ($states as $s) {
			$phases[(int)$s['phase']] = ($phases[(int)$s['phase']] ?? 0) + 1;
			$forecastInput[] = (int)$s['due_at'];
		}
		$phases[Fsrs::PHASE_NEW] = max(0, $total - count($states));
		$weak = [];
		$cards = $this->store->cards($deckId);
		$byId = [];
		foreach ($cards as $c) {
			$byId[(int)$c['id']] = $c;
		}
		foreach ($byCard as $cardId => $stat) {
			if (!isset($byId[$cardId])) {
				continue;
			}
			$weak[] = [
				'id' => $cardId,
				'front' => (string)$byId[$cardId]['front'],
				'reviews' => $stat['reviews'],
				'again' => $stat['again'],
				'rate' => round($stat['again'] / max(1, $stat['reviews']), 3),
			];
		}
		usort($weak, static fn (array $a, array $b): int => ($b['rate'] <=> $a['rate']) ?: ($b['reviews'] <=> $a['reviews']));
		return [
			'id' => $deckId,
			'total' => $total,
			'learned' => count($states),
			'mastery' => round(Mastery::deck(array_values($states), $total), 3),
			'reviews' => count($reviews),
			'correct' => $correct,
			'retention' => Mastery::retention(count($reviews), $correct),
			'ratings' => $byRating,
			'days' => array_values($byDay),
			'phases' => $phases,
			'forecast' => Mastery::forecast($forecastInput, time(), 30),
			'weak' => array_slice($weak, 0, 10),
			'learners' => $this->store->learnerCount($deckId, $from),
			'classStats' => $this->access->isOwner($deckId),
		];
	}

	/** CSV for the teacher: one row per learner, aggregates only. */
	public function classCsv(int $deckId): string {
		/* Per-learner counters are for the deck owner (the teacher) only, not for co-editors. */
		if (!$this->access->isOwner($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		$rows = $this->store->classRows($deckId, time() - 90 * 86400);
		$out = "user,reviews,correct,retention,last_review\n";
		foreach ($rows as $r) {
			$out .= sprintf(
				"%s,%d,%d,%.3f,%s\n",
				preg_match('/^[=+\-@\t\r]/', (string)$r['uid']) ? "'" . $r['uid'] : $r['uid'],
				$r['reviews'],
				$r['correct'],
				$r['reviews'] > 0 ? $r['correct'] / $r['reviews'] : 0,
				gmdate('Y-m-d', $r['last'])
			);
		}
		return $out;
	}
}
