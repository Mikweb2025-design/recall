<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Service;

use OCA\Recall\Service\Access;
use OCA\Recall\Service\Clock;
use OCA\Recall\Tests\TestCase;

/** Memory Clock: own answers only, and only from decks the learner may still read. */
class ClockTest extends TestCase {
	private FakeStore $store;
	private FakeSession $session;
	private Clock $clock;
	private int $now = 1800000000;

	private function setup(): void {
		$this->store = new FakeStore();
		$this->session = new FakeSession();
		$this->clock = new Clock($this->store, new Access($this->store, new FakeGroups(['bob' => ['klasse']], [], ['klasse']), $this->session));
		$this->store->addDeck('alice', 1);
		$this->store->addDeck('dave', 2);
		$this->store->addCard(1, 10, 'capital of {{c1::Rome}} **now**');
		$this->store->addCard(2, 20, 'private');
		$this->store->addShareRow(1, 'group', 'klasse', 'learn');
		foreach ([['alice', 10, 1], ['bob', 10, 1], ['bob', 20, 2]] as $i => [$uid, $card, $deck]) {
			foreach ([20, 10] as $k => $ago) {
				$this->store->log[] = ['id' => $i * 10 + $k, 'uid' => $uid, 'card_id' => $card, 'deck_id' => $deck, 'rating' => 3, 'prev_interval' => $k * 864000, 'stability' => 10, 'reviewed_at' => $this->now - $ago * 86400 + $i * 100, 'elapsed_ms' => 3000];
			}
		}
	}

	private function status(callable $fn): string {
		try {
			$fn();
			return 'ok';
		} catch (\RuntimeException $e) {
			return $e->getMessage();
		}
	}

	private function recent(array $report): array {
		return array_merge(...array_column($report['hours'], 'recent'));
	}

	public function tests(): array {
		return [
			'foreign, unknown and negative decks are refused' => function (): void {
				$this->setup();
				$this->session->as('bob');
				$this->assertSame('forbidden', $this->status(fn () => $this->clock->report(2)));
				$this->assertSame('forbidden', $this->status(fn () => $this->clock->report(999)));
				$this->assertSame('forbidden', $this->status(fn () => $this->clock->report(-1)));
				$this->assertSame('ok', $this->status(fn () => $this->clock->report(1)));
			},
			'a learner gets only their own answers from readable decks' => function (): void {
				$this->setup();
				$this->session->as('bob');
				$r = $this->clock->report(0, 'Europe/Rome', $this->now);
				$this->assertSame(1, $r['tests']);
				$list = $this->recent($r);
				$this->assertSame(1, count($list));
				$this->assertSame('capital of […] now', $list[0]['front']);
				$this->assertSame(false, $list[0]['edit']);
				$this->assertSame('Europe/Rome', $r['timezone']);
			},
			'the owner may open the card; a bad zone falls back to UTC' => function (): void {
				$this->setup();
				$this->session->as('alice');
				$r = $this->clock->report(1, '../etc/passwd', $this->now);
				$this->assertSame('UTC', $r['timezone']);
				$this->assertSame(true, $this->recent($r)[0]['edit']);
			},
			'a deleted card still counts but is not listed' => function (): void {
				$this->setup();
				$this->session->as('alice');
				unset($this->store->cards[10]);
				$r = $this->clock->report(1, '', $this->now);
				$this->assertSame(1, $r['tests']);
				$this->assertSame([], $this->recent($r));
			},
		];
	}
}
