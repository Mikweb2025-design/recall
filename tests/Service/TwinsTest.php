<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Service;

use OCA\Recall\Service\Access;
use OCA\Recall\Service\Twins;
use OCA\Recall\Tests\TestCase;

/** Twin Cards: only readable decks, only the signed-in learner's states, twins never cross decks. */
class TwinsTest extends TestCase {
	private FakeStore $store;
	private FakeSession $session;
	private Twins $twins;

	private function setup(): void {
		$this->store = new FakeStore();
		$this->session = new FakeSession();
		$this->twins = new Twins($this->store, new Access($this->store, new FakeGroups(['bob' => ['klasse']], [], ['klasse']), $this->session));
		$this->store->addDeck('alice', 1);
		$this->store->addDeck('dave', 2);
		$this->store->addCard(1, 10, 'affect', 'to influence');
		$this->store->addCard(1, 11, 'effect', 'a result');
		$this->store->addCard(1, 12, 'dog', 'der Hund');
		$this->store->addCard(1, 13, 'mouth', 'der Mund');
		$this->store->addCard(2, 20, 'affects', 'other deck');
		$this->store->addShareRow(1, 'group', 'klasse', 'learn');
		$this->store->lensStates['bob'][12] = ['stability' => 2.0, 'lapses' => 3, 'last_review' => time() - 30 * 86400];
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
			'decks of others are refused and never searched' => function (): void {
				$this->setup();
				$this->session->as('bob');
				$this->assertSame('forbidden', $this->status(fn () => $this->twins->find(2)));
				$this->assertSame('forbidden', $this->status(fn () => $this->twins->find(999)));
				$this->assertSame('forbidden', $this->status(fn () => $this->twins->find(-1)));
				$r = $this->twins->find();
				$this->assertSame(4, $r['searched']);
			},
			'own lapses put a family first, other learners see it as ahead' => function (): void {
				$this->setup();
				$this->session->as('bob');
				$r = $this->twins->find(1);
				$this->assertSame('ok', $r['status']);
				$this->assertSame(2, $r['found']);
				$this->assertSame(1, $r['tripping']);
				$this->assertSame('tripping', $r['groups'][0]['status']);
				$this->assertSame('a', $r['groups'][0]['side']);
				$this->assertSame(false, $r['groups'][0]['edit']);
				$this->assertSame(3, $r['groups'][0]['lapses']);
				$this->session->as('alice');
				$r = $this->twins->find(1);
				$this->assertSame(0, $r['tripping']);
				$this->assertSame('ahead', $r['groups'][0]['status']);
				$this->assertSame(true, $r['groups'][0]['edit']);
			},
			'no cards and no twins are said as such' => function (): void {
				$this->setup();
				$this->session->as('nobody');
				$this->assertSame('nocards', $this->twins->find()['status']);
				$this->session->as('dave');
				$this->assertSame('none', $this->twins->find(2)['status']);
			},
		];
	}
}
