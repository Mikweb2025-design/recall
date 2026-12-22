<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Service;

use OCA\Recall\Service\Access;
use OCA\Recall\Service\Garden;
use OCA\Recall\Service\Reviews;
use OCA\Recall\Tests\TestCase;
use OCP\IL10N;

/** Memory Garden: own states only, and the two focused review modes keep the deck permissions. */
class GardenTest extends TestCase {
	private FakeStore $store;
	private FakeSession $session;
	private Garden $garden;
	private Reviews $reviews;

	private function setup(): void {
		$this->store = new FakeStore();
		$this->session = new FakeSession();
		$access = new Access($this->store, new FakeGroups(['bob' => ['klasse'], 'carol' => ['klasse']], [], ['klasse']), $this->session);
		$this->garden = new Garden($this->store, $access);
		$this->reviews = new Reviews($this->store, $access, new class() implements IL10N {
		});
		$this->store->addDeck('alice', 1);
		$this->store->addDeck('dave', 2);
		foreach ([10, 11, 12] as $id) {
			$this->store->addCard(1, $id, "card  $id {{c1::secret}} **bold**");
		}
		$this->store->addCard(2, 20);
		$this->store->addShareRow(1, 'group', 'klasse', 'learn');
	}

	private function row(float $stability, int $agoDays, int $dueInDays): array {
		$now = time();
		return ['stability' => $stability, 'difficulty' => 5.0, 'reps' => 2, 'lapses' => 1, 'phase' => 2, 'last_review' => $now - $agoDays * 86400, 'due_at' => $now + $dueInDays * 86400, 'suspended' => 0];
	}

	private function status(callable $fn): string {
		try {
			$fn();
			return 'ok';
		} catch (\RuntimeException $e) {
			return $e->getMessage();
		}
	}

	public function tests(): array {
		return [
			'strangers, unknown and deleted decks are refused' => function (): void {
				$this->setup();
				$this->session->as('dave');
				$this->assertSame('forbidden', $this->status(fn () => $this->garden->deck(1)));
				$this->assertSame('forbidden', $this->status(fn () => $this->garden->deck(0)));
				$this->assertSame('forbidden', $this->status(fn () => $this->garden->deck(999)));
				$this->store->deleteDeck(1);
				$this->session->as('bob');
				$this->assertSame('forbidden', $this->status(fn () => $this->garden->deck(1)));
			},
			'in a shared deck everybody sees only their own plants' => function (): void {
				$this->setup();
				$this->store->states['bob'][10] = $this->row(12.0, 30, -5);
				$this->session->as('bob');
				$bob = $this->garden->deck(1);
				$this->assertSame(2, $bob['seeds']);
				$this->assertSame(1, $bob['due']);
				foreach (['carol', 'alice'] as $uid) {
					$this->session->as($uid);
					$g = $this->garden->deck(1);
					$this->assertSame(3, $g['seeds'], $uid);
					$this->assertSame(0, $g['due'], $uid);
				}
			},
			'the answer of a cloze card is not given away' => function (): void {
				$this->setup();
				$this->session->as('bob');
				$this->assertSame('card 10 […] bold', $this->garden->deck(1)['plants'][0]['front']);
			},
			'review of one chosen card: permissions, then only that card' => function (): void {
				$this->setup();
				$this->store->states['bob'][11] = $this->row(12.0, 1, 11);
				$this->session->as('bob');
				$next = $this->reviews->next(1, false, null, 'card', 11);
				$this->assertSame(11, $next['card']['id'], 'even when it is not due');
				$this->assertSame('not_found', $this->status(fn () => $this->reviews->next(1, false, null, 'card', 20)), 'card of another deck');
				$this->assertSame('forbidden', $this->status(fn () => $this->reviews->next(null, false, null, 'card', 20)), 'card of a private deck');
				$this->assertSame('forbidden', $this->status(fn () => $this->reviews->next(2, false, null, 'wilted')));
				$done = $this->reviews->answer(['cardId' => 11, 'rating' => 3, 'clientId' => 'garden-key-001', 'focus' => 'card']);
				$this->assertSame(null, $done['next']);
			},
			'watering offers the most forgotten due card and never a new one' => function (): void {
				$this->setup();
				$this->store->states['bob'][10] = $this->row(12.0, 13, -1);
				$this->store->states['bob'][12] = $this->row(2.0, 13, -1);
				$this->session->as('bob');
				$this->assertSame(12, $this->reviews->next(1, false, null, 'wilted')['card']['id']);
				unset($this->store->states['bob']);
				$this->assertTrue($this->reviews->next(1, false, null, 'wilted')['done']);
			},
		];
	}
}
