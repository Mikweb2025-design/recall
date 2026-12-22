<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCA\Recall\Domain\Fsrs;
use OCA\Recall\Domain\Scheduler;
use OCA\Recall\Domain\Validator;
use OCP\IL10N;

/** The review loop: what to show now, apply a rating, aggregate the day. */
class Reviews {
	public function __construct(
		private Store $store,
		private Access $access,
		private IL10N $l10n,
	) {
	}

	private function settings(): array {
		$s = $this->store->settings($this->access->uid());
		return [
			'newPerDay' => max(0, min(200, (int)($s['newPerDay'] ?? Scheduler::DEFAULT_NEW_PER_DAY))),
			'dueRatio' => max(0.0, min(1.0, (float)($s['dueRatio'] ?? 0.6))),
			'dailyLimit' => max(10, min(500, (int)($s['dailyLimit'] ?? 100))),
		];
	}

	/**
	 * Next card for the deck, or for any deck when $deckId is null.
	 * $focus narrows a normal session: 'card' = just this one card ($focusCard), whenever it is due;
	 * 'wilted' = only cards that are due, the most forgotten first (Memory Garden).
	 */
	public function next(?int $deckId, bool $cram = false, ?int $exclude = null, string $focus = '', ?int $focusCard = null): array {
		$uid = $this->access->uid();
		$settings = $this->settings();
		$now = time();
		if ($deckId !== null) {
			if (!$this->access->canRead($deckId)) {
				throw new \RuntimeException('forbidden');
			}
			$candidates = [$deckId];
		} else {
			$candidates = $this->access->readableDeckIds();
		}

		$cardId = null;
		$chosen = null;

		if ($cram) {
			/* Practice mode: ignore due dates and daily limits, never reschedule. */
			$target = $deckId ?? ($candidates[0] ?? null);
			if ($target !== null) {
				if (!$this->access->canRead($target)) {
					throw new \RuntimeException('forbidden');
				}
				$cards = $this->store->cards($target, '', 1000);
				if ($exclude !== null && count($cards) > 1) {
					$cards = array_values(array_filter($cards, static fn (array $c): bool => (int)$c['id'] !== $exclude));
				}
				if ($cards !== []) {
					$pick = $cards[random_int(0, count($cards) - 1)];
					$cardId = (int)$pick['id'];
					$chosen = $target;
				}
			}
		}

		if (!$cram && $focus === 'card') {
			$card = $focusCard !== null ? $this->store->card($focusCard) : null;
			if ($card === null || ($deckId !== null && (int)$card['deck_id'] !== $deckId)) {
				throw new \RuntimeException('not_found');
			}
			if (!$this->access->canRead((int)$card['deck_id'])) {
				throw new \RuntimeException('forbidden');
			}
			$cardId = $focusCard;
			$chosen = (int)$card['deck_id'];
		} elseif (!$cram && $focus === 'wilted') {
			foreach ($candidates as $id) {
				$queue = (new Scheduler())->wilted($this->store->dueCards($uid, $id, $now, 5000), $now);
				if ($queue !== []) {
					$cardId = $queue[0];
					$chosen = $id;
					break;
				}
			}
		} elseif ($cardId === null) {
			foreach ($candidates as $id) {
				$deck = $this->store->deck($id);
				if ($deck === null || $deck['deleted_at'] !== null) {
					continue;
				}
				$limit = max(10, min(500, (int)($deck['daily_limit'] ?? 100)));
				$due = $this->store->dueCards($uid, $id, $now);
				$new = $this->store->newCards($uid, $id);
				$queue = (new Scheduler())->queue($due, $new, $now, [
					'newPerDay' => $settings['newPerDay'],
					'dueRatio' => $settings['dueRatio'],
					'limit' => $limit,
				]);
				if ($queue !== []) {
					$cardId = $queue[0];
					$chosen = $id;
					break;
				}
			}
		}
		if ($cardId === null || $chosen === null) {
			return ['done' => true, 'card' => null, 'counts' => ['due' => 0, 'new' => 0, 'done' => 0], 'deckId' => $deckId];
		}

		$card = $this->store->card($cardId);
		if ($card === null) {
			return ['done' => true, 'card' => null, 'counts' => ['due' => 0, 'new' => 0, 'done' => 0], 'deckId' => $deckId];
		}
		$state = $this->store->state($uid, $cardId);
		$fsrsState = $this->fsrsState($state);
		$fsrs = new Fsrs();
		$today = strtotime('today 00:00:00');
		$counts = $focus === 'card' ? ['due' => 1, 'new' => 0, 'done' => 0] : $this->store->todayCounts($uid, $chosen, $today, $now);
		if ($focus === 'wilted') {
			$counts['new'] = 0;
		}
		return [
			'done' => false,
			'deckId' => $chosen,
			'card' => [
				'id' => $cardId,
				'front' => (string)$card['front'],
				'back' => (string)$card['back'],
				'tags' => array_values(array_filter(explode(',', (string)($card['tags'] ?? '')))),
				'media' => isset($card['media']) && $card['media'] !== '' ? (string)$card['media'] : null,
				'phase' => (int)($state['phase'] ?? 0),
			],
			'state' => [
				'phase' => (int)($state['phase'] ?? 0),
				'reps' => (int)($state['reps'] ?? 0),
				'lapses' => (int)($state['lapses'] ?? 0),
				'dueAt' => isset($state['due_at']) ? gmdate('c', (int)$state['due_at']) : null,
				'stability' => round((float)($state['stability'] ?? 0.0), 2),
			],
			'preview' => $fsrs->preview($fsrsState, $now),
			'counts' => ['due' => $counts['due'], 'new' => $counts['new'], 'done' => $counts['done']],
			'cram' => $cram,
		];
	}

	public function answer(array $body): array {
		$uid = $this->access->uid();
		$cardId = (int)($body['cardId'] ?? 0);
		$card = $this->store->card($cardId);
		if ($card === null) {
			throw new \RuntimeException('not_found');
		}
		$deckId = (int)$card['deck_id'];
		if (!$this->access->canRead($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		if (!is_numeric($body['rating'] ?? null) || (int)$body['rating'] < 1 || (int)$body['rating'] > 4) {
			throw new \RuntimeException('invalid_rating');
		}
		$rating = Validator::rating($body['rating']);
		$clientId = Validator::clientId((string)($body['clientId'] ?? ''));
		$cram = !empty($body['cram']);
		$focus = (string)($body['focus'] ?? '');
		$now = time();
		$state = $this->store->state($uid, $cardId);
		$current = $this->fsrsState($state);
		$fsrs = new Fsrs();
		$result = $fsrs->review($current, $rating, $now);
		$dueAt = $now + $result['interval'];
		$prevInterval = $state === null || (int)($state['last_review'] ?? 0) === 0 ? 0 : max(0, $now - (int)$state['last_review']);
		$today = strtotime('today 00:00:00');

		if (!$cram) {
			/* Insert the review first: UNIQUE(client_id) makes replays idempotent.
			 * Only if this is a genuinely new answer do we advance the FSRS state. */
			$reviewId = $this->store->insertReview(
				$uid,
				$cardId,
				$deckId,
				$rating,
				max(0, min(3600000, (int)($body['elapsedMs'] ?? 0))),
				$prevInterval,
				$result['interval'],
				$result['stability'],
				$result['difficulty'],
				$clientId,
				$now
			);
			if ($reviewId === null) {
				$counts = $this->store->todayCounts($uid, $deckId, $today, $now);
				$next = $this->safeNext($deckId, $focus);
				return [
					'ok' => true,
					'duplicate' => true,
					'cardId' => $cardId,
					'state' => null,
					'counts' => ['due' => $counts['due'], 'new' => $counts['new'], 'done' => $counts['done']],
					'next' => $next['done'] ? null : $next,
					'cram' => false,
				];
			}
			$this->store->saveState($uid, $cardId, [
				'stability' => $result['stability'],
				'difficulty' => $result['difficulty'],
				'reps' => $result['reps'],
				'lapses' => $result['lapses'],
				'phase' => $result['phase'],
				'dueAt' => $dueAt,
				'lastReview' => $now,
			]);
			$seconds = max(0, min(3600, (int)($body['elapsedMs'] ?? 0) / 1000));
			$this->store->bumpDaily($uid, gmdate('Y-m-d', $now), 1, $rating >= 2 ? 1 : 0, (int)round($seconds / 60), $state === null ? 1 : 0);
		}

		$counts = $this->store->todayCounts($uid, $deckId, $today, $now);
		$next = $cram ? $this->next($deckId, true, $cardId) : $this->safeNext($deckId, $focus);
		if ($focus === 'wilted') {
			$counts['new'] = 0;
		}
		return [
			'ok' => true,
			'cardId' => $cardId,
			'state' => [
				'phase' => $result['phase'],
				'stability' => round($result['stability'], 2),
				'difficulty' => round($result['difficulty'], 2),
				'dueAt' => $dueAt,
				'interval' => $result['interval'],
			],
			'counts' => ['due' => $counts['due'], 'new' => $counts['new'], 'done' => $counts['done']],
			'next' => $next['done'] ? null : $next,
			'cram' => $cram,
		];
	}

	private function safeNext(int $deckId, string $focus = ''): array {
		if ($focus === 'card') {
			return ['done' => true, 'card' => null]; /* a single card was asked for, and it is answered */
		}
		try {
			return $this->next($deckId, false, null, $focus);
		} catch (\Throwable) {
			return ['done' => true, 'card' => null];
		}
	}

	/** Today's summary, optionally per deck. */
	public function summary(?int $deckId = null): array {
		$uid = $this->access->uid();
		$today = strtotime('today 00:00:00');
		$now = time();
		if ($deckId !== null && !$this->access->canRead($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		$decks = $deckId !== null ? [$deckId] : $this->access->readableDeckIds();
		$reviews = 0;
		$correct = 0;
		$minutes = 0;
		$againCards = [];
		foreach ($decks as $id) {
			if (!$this->access->canRead($id)) {
				continue;
			}
			foreach ($this->store->reviewsForDeckSince($uid, $id, $today) as $r) {
				$reviews++;
				if ((int)$r['rating'] >= 2) {
					$correct++;
				} else {
					$againCards[(int)$r['card_id']] = true;
				}
				$minutes += (int)round(((int)$r['elapsed_ms']) / 60000);
			}
		}
		$daily = $this->store->daily($uid, 400);
		$days = array_map(static fn (array $d): string => $d['day'], $daily);
		return [
			'reviews' => $reviews,
			'correct' => $correct,
			'minutes' => $minutes,
			'again' => count($againCards),
			'retention' => $reviews > 0 ? round($correct / $reviews, 3) : 0.0,
			'streak' => \OCA\Recall\Domain\Mastery::streak($days, gmdate('Y-m-d', $now)),
			'longestStreak' => \OCA\Recall\Domain\Mastery::longestStreak($days),
			'today' => gmdate('Y-m-d', $now),
		];
	}

	private function fsrsState(?array $state): array {
		return [
			'stability' => (float)($state['stability'] ?? 0.0),
			'difficulty' => (float)($state['difficulty'] ?? 0.0),
			'reps' => (int)($state['reps'] ?? 0),
			'lapses' => (int)($state['lapses'] ?? 0),
			'phase' => (int)($state['phase'] ?? Fsrs::PHASE_NEW),
			'lastReview' => isset($state['last_review']) && (int)$state['last_review'] > 0 ? (int)$state['last_review'] : null,
		];
	}
}
