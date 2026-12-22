<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCA\Recall\Domain\Fsrs;
use OCA\Recall\Domain\MemoryGarden;
use OCA\Recall\Domain\Scheduler;
use OCA\Recall\Domain\Text;

/** Memory Garden of one deck: always the signed-in learner's own states, also in a shared deck. */
class Garden {
	public function __construct(
		private Store $store,
		private Access $access,
	) {
	}

	public function deck(int $deckId, ?int $now = null): array {
		if ($deckId <= 0 || !$this->access->canRead($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		$now ??= time();
		$uid = $this->access->uid();
		$deck = $this->store->deck($deckId);
		$settings = $this->store->settings($uid);
		$newPerDay = max(0, min(200, (int)($settings['newPerDay'] ?? Scheduler::DEFAULT_NEW_PER_DAY)));

		$states = [];
		$due = 0;
		$nextDue = null;
		foreach ($this->store->statesForDeck($uid, $deckId) as $id => $s) {
			$last = (int)($s['last_review'] ?? 0);
			$state = [
				'stability' => (float)$s['stability'],
				'difficulty' => (float)$s['difficulty'],
				'reps' => (int)$s['reps'],
				'lapses' => (int)$s['lapses'],
				'phase' => (int)$s['phase'],
				'lastReview' => $last > 0 ? $last : null,
				'dueAt' => (int)$s['due_at'],
				'suspended' => !empty($s['suspended']),
			];
			$states[(int)$id] = $state;
			if ($state['suspended'] || MemoryGarden::isSeed($state)) {
				continue;
			}
			if ($state['dueAt'] <= $now) {
				$due++;
			} elseif ($nextDue === null || $state['dueAt'] < $nextDue) {
				$nextDue = $state['dueAt'];
			}
		}

		$cards = [];
		foreach ($this->store->cardFronts($deckId, MemoryGarden::MAX_PLANTS) as $c) {
			$cards[] = ['id' => (int)$c['id'], 'front' => self::label((string)$c['front'])];
		}
		$garden = MemoryGarden::grow($cards, $states, $now, $newPerDay);
		return [
			'status' => $cards === [] ? 'nodata' : 'ok',
			'deckId' => $deckId,
			'title' => (string)($deck['title'] ?? ''),
			'now' => $now,
			'days' => MemoryGarden::HORIZON,
			'curve' => Fsrs::curve(),
			'newPerDay' => $newPerDay,
			'totalCards' => $this->store->cardCount($deckId),
			'due' => $due,
			'nextDue' => $nextDue,
		] + $garden;
	}

	/** One readable line for a plant; a cloze keeps its gap, so the garden never gives the answer away. */
	private static function label(string $front): string {
		$s = preg_replace('/\{\{c\d+::.*?\}\}/su', '[…]', $front) ?? $front;
		$s = preg_replace('/\*\*([^*]+)\*\*/u', '$1', $s) ?? $s;
		$s = preg_replace('/`([^`]+)`/u', '$1', $s) ?? $s;
		$s = trim(preg_replace('/\s+/u', ' ', $s) ?? $s);
		return Text::truncate($s, 160);
	}
}
