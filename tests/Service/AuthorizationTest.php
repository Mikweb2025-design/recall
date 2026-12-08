<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Service;

use OCA\Recall\Service\Access;
use OCA\Recall\Service\Decks;
use OCA\Recall\Service\Reviews;
use OCA\Recall\Service\Roles;
use OCA\Recall\Service\Statistics;
use OCA\Recall\Tests\TestCase;
use OCP\IConfig;
use OCP\IL10N;

/** Who may read, change, share and see statistics: the rules every route relies on. */
class AuthorizationTest extends TestCase {
	private FakeStore $store;
	private FakeSession $session;
	private Access $access;
	private Decks $decks;

	private function setup(): void {
		$this->store = new FakeStore();
		$this->session = new FakeSession();
		$groups = new FakeGroups(['bob' => ['klasse'], 'carol' => ['klasse']], ['root'], ['klasse']);
		$this->access = new Access($this->store, $groups, $this->session);
		$this->decks = new Decks($this->store, $this->access);
		$this->store->addDeck('alice', 1);
		$this->store->addCard(1, 10);
		$this->store->addCard(1, 11);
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
			'a stranger has no role on a private deck' => function (): void {
				$this->setup();
				$this->session->as('dave');
				$this->assertSame(Access::NONE, $this->access->role(1));
				$this->assertSame('not_found', $this->status(fn () => $this->decks->get(1)));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->cards(1)));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->addCard(1, ['front' => 'x', 'back' => 'y'])));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->updateCard(10, ['front' => 'x', 'back' => 'y'])));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->deleteCard(10)));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->suspendCard(10, true)));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->update(1, ['title' => 'mine now'])));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->delete(1)));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->shares(1)));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->addShare(1, 'user', 'dave', 'edit')));
				$this->assertSame('t1', $this->store->decks[1]['title']);
				$this->assertSame(2, $this->store->cardCount(1));
			},
			'a group share with learn lets members read but never write or reshare' => function (): void {
				$this->setup();
				$this->store->addShareRow(1, 'group', 'klasse', 'learn');
				$this->session->as('bob');
				$this->assertSame(Access::LEARN, $this->access->role(1));
				$this->assertSame('ok', $this->status(fn () => $this->decks->cards(1)));
				$this->assertSame('ok', $this->status(fn () => $this->decks->suspendCard(10, true)));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->addCard(1, ['front' => 'x', 'back' => 'y'])));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->updateCard(10, ['front' => 'x', 'back' => 'y'])));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->deleteCard(10)));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->update(1, ['title' => 'x'])));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->delete(1)));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->shares(1)));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->addShare(1, 'user', 'dave', 'learn')));
				$this->session->as('dave');
				$this->assertSame(Access::NONE, $this->access->role(1));
			},
			'an edit share changes cards but not the deck ownership, shares or deletion' => function (): void {
				$this->setup();
				$this->store->addShareRow(1, 'user', 'bob', 'edit');
				$this->session->as('bob');
				$this->assertSame('ok', $this->status(fn () => $this->decks->updateCard(10, ['front' => 'new', 'back' => 'y'])));
				$this->assertSame('ok', $this->status(fn () => $this->decks->addCard(1, ['front' => 'x', 'back' => 'y'])));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->delete(1)));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->addShare(1, 'user', 'carol', 'edit')));
				$this->assertSame('forbidden', $this->status(fn () => $this->decks->deleteShare($this->store->shares[0]['id'])));
				$this->assertSame('not_found', $this->status(fn () => $this->decks->restore(1)));
			},
			'a deleted deck is invisible to everybody but cannot be restored by others' => function (): void {
				$this->setup();
				$this->store->addShareRow(1, 'user', 'bob', 'edit');
				$this->session->as('alice');
				$this->decks->delete(1);
				$this->session->as('bob');
				$this->assertSame(Access::NONE, $this->access->role(1));
				$this->assertSame('not_found', $this->status(fn () => $this->decks->restore(1)));
				$this->assertSame([], $this->access->readableDeckIds());
			},
			'card and deck limits are enforced' => function (): void {
				$this->setup();
				$this->session->as('alice');
				for ($i = 0; $i < Decks::MAX_CARDS_PER_DECK; $i++) {
					$this->store->cards[1000 + $i] = ['id' => 1000 + $i, 'deck_id' => 1, 'front' => 'q', 'back' => 'a'];
				}
				$this->assertSame('limit_reached', $this->status(fn () => $this->decks->addCard(1, ['front' => 'x', 'back' => 'y'])));
				$this->assertSame(0, $this->decks->addBulk(1, "a | b\nc | d")['added']);
			},
			'class statistics export is for the deck owner only' => function (): void {
				$this->setup();
				$this->store->addShareRow(1, 'user', 'bob', 'edit');
				$this->store->addShareRow(1, 'group', 'klasse', 'learn');
				$this->store->reviews = [['uid' => '=cmd|x', 'reviews' => 3, 'correct' => 2, 'last' => 86400]];
				$stats = new Statistics($this->store, $this->access);
				$this->session->as('alice');
				$csv = $stats->classCsv(1);
				$this->assertTrue(str_contains($csv, "'=cmd|x"), 'spreadsheet formulas are neutralised');
				$this->session->as('bob');
				$this->assertSame('forbidden', $this->status(fn () => $stats->classCsv(1)), 'co-editor');
				$this->session->as('carol');
				$this->assertSame('forbidden', $this->status(fn () => $stats->classCsv(1)), 'student');
				$this->session->as('dave');
				$this->assertSame('forbidden', $this->status(fn () => $stats->classCsv(1)), 'stranger');
				$this->assertSame('forbidden', $this->status(fn () => $stats->deck(1)));
			},
			'reviews: no answering, summary or practice on a deck you cannot read' => function (): void {
				$this->setup();
				$reviews = new Reviews($this->store, $this->access, new class() implements IL10N {
				});
				$this->session->as('dave');
				$this->assertSame('forbidden', $this->status(fn () => $reviews->answer(['cardId' => 10, 'rating' => 3, 'clientId' => 'abcdefgh-1'])));
				$this->assertSame('forbidden', $this->status(fn () => $reviews->summary(1)));
				$this->assertSame('forbidden', $this->status(fn () => $reviews->next(1)));
				$this->assertSame('forbidden', $this->status(fn () => $reviews->next(1, true)));
				$this->assertSame('not_found', $this->status(fn () => $reviews->answer(['cardId' => 999, 'rating' => 3])));
			},
			'reviews: invalid ratings are rejected and the idempotency key is per user' => function (): void {
				$this->setup();
				$this->store->addShareRow(1, 'group', 'klasse', 'learn');
				$reviews = new Reviews($this->store, $this->access, new class() implements IL10N {
				});
				$this->session->as('bob');
				foreach ([0, 5, 'x', null, -1] as $bad) {
					$this->assertSame('invalid_rating', $this->status(fn () => $reviews->answer(['cardId' => 10, 'rating' => $bad, 'clientId' => 'abcdefgh-2'])));
				}
				$first = $reviews->answer(['cardId' => 10, 'rating' => 3, 'clientId' => 'same-key-0001']);
				$again = $reviews->answer(['cardId' => 10, 'rating' => 3, 'clientId' => 'same-key-0001']);
				$this->assertTrue(!isset($first['duplicate']));
				$this->assertTrue(($again['duplicate'] ?? false) === true, 'replay is a no-op');
				$this->session->as('carol');
				$other = $reviews->answer(['cardId' => 10, 'rating' => 3, 'clientId' => 'same-key-0001']);
				$this->assertTrue(!isset($other['duplicate']), 'another account is never swallowed by the same id');
			},
			'roles: students cannot promote themselves unless the admin opened the mode' => function (): void {
				$this->setup();
				$cfg = new class() implements IConfig {
					public string $roles = '';
					public function getAppValue(string $app, string $key, string $default = ''): string {
						return $this->roles !== '' ? $this->roles : $default;
					}
					public function setAppValue(string $app, string $key, string $value): void {
						$this->roles = $value;
					}
				};
				$groups = new FakeGroups(['bob' => ['klasse'], 'tina' => ['lehrer'], 'root' => []], ['root'], ['klasse', 'lehrer']);
				$roles = new Roles($cfg, $groups, $this->session, $this->store);
				$this->store->settingsByUid['bob'] = ['role' => 'teacher'];
				$this->session->as('bob');
				$this->assertSame('student', $roles->me()['role'], 'managed mode ignores the self-declared role');
				$this->assertSame('forbidden_role', $this->status(fn () => $roles->require('liveHost')));
				$this->assertSame('forbidden_role', $this->status(fn () => $roles->require('classes')));
				$roles->save(['mode' => 'managed', 'teacherGroups' => ['lehrer', 'nonexistent'], 'teacherUsers' => ['alice']]);
				$this->assertSame(['lehrer'], $roles->config()['teacherGroups'], 'unknown groups are dropped');
				$this->session->as('tina');
				$this->assertSame('teacher', $roles->me()['role']);
				$this->session->as('root');
				$this->assertSame('teacher', $roles->me()['role'], 'admins are teachers by default');
				$roles->save(['mode' => 'open']);
				$this->session->as('bob');
				$this->assertSame('teacher', $roles->me()['role'], 'open mode lets people declare themselves');
			},
		];
	}
}
