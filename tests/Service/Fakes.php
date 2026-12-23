<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Service;

use OCA\Recall\Db\Store;
use OCP\IGroupManager;
use OCP\IUser;
use OCP\IUserSession;

/** In-memory Store: decks, cards, shares and reviews, enough for the permission rules. */
class FakeStore extends Store {
	public array $decks = [];
	public array $cards = [];
	public array $shares = [];
	public array $reviews = [];
	public array $settingsByUid = [];
	private int $seq = 100;

	public function __construct() {
	}

	public function addDeck(string $owner, int $id): void {
		$this->decks[$id] = ['id' => $id, 'uid' => $owner, 'title' => 't' . $id, 'description' => '', 'lang' => 'de', 'topic' => '', 'color' => '#0d9488', 'daily_limit' => 100, 'deleted_at' => null, 'updated_at' => 1, 'created_at' => 1];
	}

	public function addCard(int $deckId, int $id, string $front = 'q', string $back = 'a'): void {
		$this->cards[$id] = ['id' => $id, 'deck_id' => $deckId, 'front' => $front, 'back' => $back, 'tags' => '', 'source' => 'manual'];
	}

	public function addShareRow(int $deckId, string $kind, string $target, string $role): void {
		$this->shares[] = ['id' => ++$this->seq, 'deck_id' => $deckId, 'kind' => $kind, 'target' => $target, 'role' => $role, 'created_at' => 1];
	}

	public function deck(int $id): ?array {
		return $this->decks[$id] ?? null;
	}

	public function ownedDecks(string $uid): array {
		return array_values(array_filter($this->decks, static fn (array $d): bool => $d['uid'] === $uid && $d['deleted_at'] === null));
	}

	public function roleForDeck(int $deckId, string $uid, array $groups): string {
		$best = '';
		foreach ($this->shares as $s) {
			if ($s['deck_id'] !== $deckId) {
				continue;
			}
			$hit = ($s['kind'] === 'user' && $s['target'] === $uid) || ($s['kind'] === 'group' && in_array($s['target'], $groups, true));
			if ($hit && ($best === '' || $s['role'] === 'edit')) {
				$best = $s['role'];
			}
		}
		return $best;
	}

	public function sharedDeckIds(string $uid, array $groups): array {
		$out = [];
		foreach ($this->shares as $s) {
			if (($s['kind'] === 'user' && $s['target'] === $uid) || ($s['kind'] === 'group' && in_array($s['target'], $groups, true))) {
				$out[] = $s['deck_id'];
			}
		}
		return array_values(array_unique($out));
	}

	public function card(int $id): ?array {
		return $this->cards[$id] ?? null;
	}

	public function decksByIds(array $ids): array {
		return array_filter(array_intersect_key($this->decks, array_flip($ids)), static fn (array $d): bool => $d['deleted_at'] === null);
	}

	public function lensCards(array $deckIds, int $limit): array {
		$rows = array_values(array_filter($this->cards, static fn (array $c): bool => in_array($c['deck_id'], $deckIds, true)));
		return array_slice($rows, 0, $limit);
	}

	public array $lensStates = [];

	public function statesForCards(string $uid, array $cardIds): array {
		return array_intersect_key($this->lensStates[$uid] ?? [], array_flip($cardIds));
	}

	public function cardsByIds(array $ids): array {
		return array_values(array_intersect_key($this->cards, array_flip($ids)));
	}

	public function cardCount(int $deckId): int {
		return count(array_filter($this->cards, static fn (array $c): bool => $c['deck_id'] === $deckId));
	}

	public function insertCard(int $deckId, string $front, string $back, string $tags, string $checksum, string $source = 'manual'): ?int {
		$id = ++$this->seq;
		$this->addCard($deckId, $id, $front, $back);
		return $id;
	}

	public function updateCard(int $id, string $front, string $back, string $tags): void {
		$this->cards[$id]['front'] = $front;
	}

	public function deleteCard(int $id): void {
		unset($this->cards[$id]);
	}

	public function deleteDeck(int $id): void {
		$this->decks[$id]['deleted_at'] = 2;
	}

	public function updateDeck(int $id, array $d): void {
		$this->decks[$id]['title'] = $d['title'];
	}

	public function share(int $id): ?array {
		foreach ($this->shares as $s) {
			if ($s['id'] === $id) {
				return $s;
			}
		}
		return null;
	}

	public function shares(int $deckId): array {
		return array_values(array_filter($this->shares, static fn (array $s): bool => $s['deck_id'] === $deckId));
	}

	public function insertShare(int $deckId, string $kind, string $target, string $role, string $by): int {
		$this->addShareRow($deckId, $kind, $target, $role);
		return $this->seq;
	}

	public function deleteShare(int $id): void {
		$this->shares = array_values(array_filter($this->shares, static fn (array $s): bool => $s['id'] !== $id));
	}

	public function classRows(int $deckId, int $fromTs): array {
		return $this->reviews;
	}

	public function settings(string $uid): array {
		return $this->settingsByUid[$uid] ?? [];
	}

	/** @var array<string,array<int,array>> uid => card id => row of recall_states */
	public array $states = [];

	public function statesForDeck(string $uid, int $deckId): array {
		return array_filter($this->states[$uid] ?? [], fn (int $id): bool => ($this->cards[$id]['deck_id'] ?? 0) === $deckId, ARRAY_FILTER_USE_KEY);
	}

	public function cardFronts(int $deckId, int $limit): array {
		return array_slice($this->cards($deckId), 0, $limit);
	}

	public function cards(int $deckId, string $search = '', int $limit = 500, int $offset = 0): array {
		return array_values(array_filter($this->cards, static fn (array $c): bool => $c['deck_id'] === $deckId));
	}

	public function suspendState(string $uid, int $cardId, bool $suspended): void {
	}

	/* Reviews::summary / answer paths */
	public array $log = [];

	public function reviewLog(string $uid, array $deckIds, int $fromTs, int $limit): array {
		$rows = array_values(array_filter($this->log, static fn (array $r): bool => $r['uid'] === $uid && in_array($r['deck_id'], $deckIds, true) && $r['reviewed_at'] >= $fromTs));
		usort($rows, static fn (array $a, array $b): int => $a['reviewed_at'] <=> $b['reviewed_at']);
		return array_slice($rows, -$limit);
	}

	public function reviewsForDeckSince(string $uid, int $deckId, int $fromTs): array {
		return [];
	}

	public function daily(string $uid, int $days = 400): array {
		return [];
	}

	public function state(string $uid, int $cardId): ?array {
		return $this->states[$uid][$cardId] ?? null;
	}

	public array $inserted = [];

	public function insertReview(string $uid, int $cardId, int $deckId, int $rating, int $elapsedMs, int $prevInterval, int $nextInterval, float $stability, float $difficulty, string $clientId, int $reviewedAt): ?int {
		$key = $uid . '|' . $clientId;
		if (isset($this->inserted[$key])) {
			return null;
		}
		$this->inserted[$key] = $rating;
		return count($this->inserted);
	}

	public function saveState(string $uid, int $cardId, array $s): void {
	}

	public function bumpDaily(string $uid, string $day, int $reviews, int $correct, int $minutes, int $newCards): void {
	}

	public function todayCounts(string $uid, int $deckId, int $fromTs, int $now): array {
		return ['due' => 0, 'new' => 0, 'done' => 0];
	}

	public function dueCards(string $uid, int $deckId, int $now, int $limit = 500): array {
		$out = [];
		foreach ($this->statesForDeck($uid, $deckId) as $id => $s) {
			if ($s['due_at'] <= $now && !$s['suspended']) {
				$out[] = ['id' => $id, 'dueAt' => $s['due_at'], 'phase' => $s['phase'], 'stability' => $s['stability'], 'lastReview' => $s['last_review']];
			}
		}
		return $out;
	}

	public function newCards(string $uid, int $deckId, int $limit = 500): array {
		return [];
	}
}

final class FakeUser implements IUser {
	public function __construct(private string $uid) {
	}

	public function getUID(): string {
		return $this->uid;
	}
}

/** Session whose current user can be switched, to act as different accounts in one test. */
final class FakeSession implements IUserSession {
	public ?IUser $user = null;

	public function as(string $uid): void {
		$this->user = new FakeUser($uid);
	}

	public function getUser(): ?IUser {
		return $this->user;
	}
}

final class FakeGroups implements IGroupManager {
	/** @param array<string,string[]> $membership uid => group ids */
	public function __construct(public array $membership = [], public array $admins = [], public array $existing = []) {
	}

	public function getUserGroupIds(IUser $user): array {
		return $this->membership[$user->getUID()] ?? [];
	}

	public function isAdmin(string $uid): bool {
		return in_array($uid, $this->admins, true);
	}

	public function groupExists(string $gid): bool {
		return in_array($gid, $this->existing, true);
	}
}
