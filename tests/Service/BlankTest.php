<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Service;

use OCA\Recall\Service\Access;
use OCA\Recall\Service\Blank;
use OCA\Recall\Tests\TestCase;

/** Blank Page: only a readable deck, only the signed-in learner's states. */
class BlankTest extends TestCase {
	private FakeStore $store;
	private FakeSession $session;
	private Blank $blank;

	private function setup(): void {
		$this->store = new FakeStore();
		$this->session = new FakeSession();
		$this->blank = new Blank($this->store, new Access($this->store, new FakeGroups(['bob' => ['klasse']], [], ['klasse']), $this->session));
		$this->store->addDeck('alice', 1);
		$this->store->addDeck('dave', 2);
		$this->store->addCard(1, 10, 'dog', 'der Hund');
		$this->store->addCard(2, 20, 'secret', 'geheim');
		$this->store->addShareRow(1, 'group', 'klasse', 'learn');
		$this->store->lensStates['alice'][10] = ['stability' => 9.0, 'lapses' => 2, 'last_review' => time(), 'suspended' => 0];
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
			'other decks are refused, also id 0' => function (): void {
				$this->setup();
				$this->session->as('bob');
				foreach ([2, 0, -1, 999] as $id) {
					$this->assertSame('forbidden', $this->status(fn () => $this->blank->page($id)));
				}
			},
			'a learner gets the shared deck with their own memory only' => function (): void {
				$this->setup();
				$this->session->as('bob');
				$r = $this->blank->page(1);
				$this->assertSame('ok', $r['status']);
				$this->assertSame(false, $r['edit']);
				$this->assertSame([10], array_column($r['cards'], 'id'));
				$this->assertSame(null, $r['cards'][0]['recall']);
				$this->session->as('alice');
				$r = $this->blank->page(1);
				$this->assertSame(true, $r['edit']);
				$this->assertSame(2, $r['cards'][0]['lapses']);
			},
			'an empty deck is said as such' => function (): void {
				$this->setup();
				$this->store->addDeck('dave', 3);
				$this->session->as('dave');
				$this->assertSame('nocards', $this->blank->page(3)['status']);
			},
		];
	}
}
