<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCA\Recall\Domain\CsvImport;
use OCA\Recall\Domain\Mastery;
use OCA\Recall\Domain\Validator;
use OCP\AppFramework\Http\JSONResponse;

/** Deck and card operations, with the API shape used by the frontend. */
class Decks {
	public function __construct(
		private Store $store,
		private Access $access,
	) {
	}

	/** @return array[] */
	public function list(): array {
		$uid = $this->access->uid();
		$today = strtotime('today 00:00:00');
		$rows = [];
		foreach ($this->access->readableDeckIds() as $id) {
			$deck = $this->store->deck($id);
			if ($deck === null || $deck['deleted_at'] !== null) {
				continue;
			}
			$rows[] = $this->shape($deck, $today);
		}
		usort($rows, static fn (array $a, array $b): int => strcmp($b['updated'], $a['updated']));
		return $rows;
	}

	public function shape(array $deck, ?int $today = null): array {
		$id = (int)$deck['id'];
		$today ??= strtotime('today 00:00:00');
		$counts = $this->store->todayCounts($this->access->uid(), $id, $today, time());
		$total = $this->store->cardCount($id);
		$states = $this->store->statesForDeck($this->access->uid(), $id);
		$mastery = Mastery::deck(array_values($states), $total);
		$role = $this->access->role($id);
		return [
			'id' => $id,
			'title' => (string)$deck['title'],
			'description' => (string)($deck['description'] ?? ''),
			'lang' => (string)($deck['lang'] ?? 'de'),
			'topic' => (string)($deck['topic'] ?? ''),
			'color' => (string)($deck['color'] ?? '#0d9488'),
			'dailyLimit' => (int)($deck['daily_limit'] ?? 100),
			'owner' => (string)$deck['uid'],
			'role' => $role,
			'schoolType' => (string)($deck['school_type'] ?? ''),
			'grade' => (string)($deck['grade'] ?? ''),
			'subject' => (string)($deck['subject'] ?? ''),
			'classId' => isset($deck['class_id']) ? (int)$deck['class_id'] : null,
			'cards' => $total,
			'today' => ['due' => $counts['due'], 'new' => $counts['new'], 'done' => $counts['done']],
			'mastery' => round($mastery, 3),
			'updated' => gmdate('c', (int)$deck['updated_at']),
		];
	}

	public function get(int $id): array {
		$deck = $this->store->deck($id);
		if ($deck === null || $deck['deleted_at'] !== null || !$this->access->canRead($id)) {
			throw new \RuntimeException('not_found');
		}
		$out = $this->shape($deck);
		$out['updatedAt'] = (int)$deck['updated_at'];
		$out['createdAt'] = (int)$deck['created_at'];
		return $out;
	}

	public const MAX_CARDS_PER_DECK = 20000;
	public const MAX_DECKS_PER_USER = 1000;

	public function create(array $body): array {
		if (count($this->store->ownedDecks($this->access->uid())) >= self::MAX_DECKS_PER_USER) {
			throw new \RuntimeException('limit_reached');
		}
		$deck = [
			'title' => Validator::title((string)($body['title'] ?? '')),
			'description' => Validator::text((string)($body['description'] ?? ''), 2000),
			'lang' => Validator::lang((string)($body['lang'] ?? 'de')),
			'topic' => Validator::text((string)($body['topic'] ?? ''), 80),
			'color' => Validator::color((string)($body['color'] ?? '#0d9488')),
			'dailyLimit' => Validator::dailyLimit($body['dailyLimit'] ?? 100),
			'schoolType' => Validator::schoolType($body['schoolType'] ?? ''),
			'grade' => Validator::grade($body['grade'] ?? ''),
			'subject' => Validator::key($body['subject'] ?? ''),
		];
		$id = $this->store->createDeck($this->access->uid(), $deck);
		return $this->get($id);
	}

	public function update(int $id, array $body): array {
		if (!$this->access->canEdit($id)) {
			throw new \RuntimeException('forbidden');
		}
		$current = $this->store->deck($id);
		if ($current === null) {
			throw new \RuntimeException('not_found');
		}
		$this->store->updateDeck($id, [
			'title' => Validator::title((string)($body['title'] ?? $current['title'])),
			'description' => Validator::text((string)($body['description'] ?? $current['description']), 2000),
			'lang' => Validator::lang((string)($body['lang'] ?? $current['lang'])),
			'topic' => Validator::text((string)($body['topic'] ?? $current['topic']), 80),
			'color' => Validator::color((string)($body['color'] ?? $current['color'])),
			'dailyLimit' => Validator::dailyLimit($body['dailyLimit'] ?? $current['daily_limit']),
			'schoolType' => Validator::schoolType($body['schoolType'] ?? $current['school_type'] ?? ''),
			'grade' => Validator::grade($body['grade'] ?? $current['grade'] ?? ''),
			'subject' => Validator::key($body['subject'] ?? $current['subject'] ?? ''),
		]);
		return $this->get($id);
	}

	public function delete(int $id): void {
		if (!$this->access->isOwner($id)) {
			throw new \RuntimeException('forbidden');
		}
		$this->store->deleteDeck($id);
	}

	public function restore(int $id): array {
		$deck = $this->store->deck($id);
		if ($deck === null || (string)$deck['uid'] !== $this->access->uid()) {
			throw new \RuntimeException('not_found');
		}
		$this->store->restoreDeck($id);
		return $this->get($id);
	}

	/** @return array{cards:array,role:string} */
	public function cards(int $deckId, string $search = ''): array {
		if (!$this->access->canRead($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		$uid = $this->access->uid();
		$states = $this->store->statesForDeck($uid, $deckId);
		$cards = [];
		foreach ($this->store->cards($deckId, $search) as $c) {
			$id = (int)$c['id'];
			$s = $states[$id] ?? null;
			$cards[] = [
				'id' => $id,
				'front' => (string)$c['front'],
				'back' => (string)$c['back'],
				'tags' => array_values(array_filter(explode(',', (string)($c['tags'] ?? '')))),
				'source' => (string)$c['source'],
				'phase' => $s === null ? 0 : (int)$s['phase'],
				'stability' => $s === null ? 0.0 : round((float)$s['stability'], 2),
				'dueAt' => $s === null ? null : (int)$s['due_at'],
				'suspended' => $s !== null && (int)$s['suspended'] === 1,
				'mastery' => $s === null ? 0.0 : round(Mastery::card((float)$s['stability'], (int)$s['phase']), 2),
			];
		}
		return ['cards' => $cards, 'role' => $this->access->role($deckId)];
	}

	public function addCard(int $deckId, array $body): ?int {
		if (!$this->access->canEdit($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		$front = Validator::text((string)($body['front'] ?? ''), Validator::MAX_FRONT);
		$back = Validator::text((string)($body['back'] ?? ''), Validator::MAX_BACK);
		if ($front === '' || $back === '') {
			throw new \RuntimeException('empty_card');
		}
		if ($this->store->cardCount($deckId) >= self::MAX_CARDS_PER_DECK) {
			throw new \RuntimeException('limit_reached');
		}
		return $this->store->insertCard($deckId, $front, $back, Validator::tags((string)($body['tags'] ?? '')), Validator::checksum($front), (string)($body['source'] ?? 'manual'));
	}

	/** @return array{added:int,skipped:int} */
	public function addBulk(int $deckId, string $raw): array {
		if (!$this->access->canEdit($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		$added = 0;
		$skipped = 0;
		$room = max(0, self::MAX_CARDS_PER_DECK - $this->store->cardCount($deckId));
		foreach (Validator::bulk($raw) as $c) {
			if ($added >= $room) {
				$skipped++;
				continue;
			}
			$id = $this->store->insertCard($deckId, $c['front'], $c['back'], '', Validator::checksum($c['front']), 'manual');
			$id === null ? $skipped++ : $added++;
		}
		return ['added' => $added, 'skipped' => $skipped];
	}

	/** @return array{added:int,skipped:int,total:int} */
	public function importCsv(int $deckId, string $csv, int $frontCol = 0, int $backCol = 1, int $tagCol = -1): array {
		if (!$this->access->canEdit($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		$parsed = CsvImport::parse($csv, $frontCol, $backCol, $tagCol);
		$added = 0;
		$skipped = $parsed['skipped'];
		$room = max(0, self::MAX_CARDS_PER_DECK - $this->store->cardCount($deckId));
		foreach ($parsed['cards'] as $c) {
			if ($added >= $room) {
				$skipped++;
				continue;
			}
			$id = $this->store->insertCard($deckId, $c['front'], $c['back'], $c['tags'], Validator::checksum($c['front']), 'csv');
			$id === null ? $skipped++ : $added++;
		}
		return ['added' => $added, 'skipped' => $skipped, 'total' => $parsed['total']];
	}

	public function updateCard(int $cardId, array $body): void {
		$card = $this->store->card($cardId);
		if ($card === null || !$this->access->canEdit((int)$card['deck_id'])) {
			throw new \RuntimeException('forbidden');
		}
		$front = Validator::text((string)($body['front'] ?? $card['front']), Validator::MAX_FRONT);
		$back = Validator::text((string)($body['back'] ?? $card['back']), Validator::MAX_BACK);
		if ($front === '' || $back === '') {
			throw new \RuntimeException('empty_card');
		}
		$this->store->updateCard($cardId, $front, $back, Validator::tags((string)($body['tags'] ?? ($card['tags'] ?? ''))));
	}

	public function deleteCard(int $cardId): void {
		$card = $this->store->card($cardId);
		if ($card === null || !$this->access->canEdit((int)$card['deck_id'])) {
			throw new \RuntimeException('forbidden');
		}
		$this->store->deleteCard($cardId);
	}

	public function suspendCard(int $cardId, bool $suspended): void {
		$card = $this->store->card($cardId);
		if ($card === null || !$this->access->canRead((int)$card['deck_id'])) {
			throw new \RuntimeException('forbidden');
		}
		$this->store->suspendState($this->access->uid(), $cardId, $suspended);
	}

	/* ------------------------------------------------------------------ shares */

	public function shares(int $deckId): array {
		if (!$this->access->isOwner($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		return array_map(static fn (array $s): array => [
			'id' => (int)$s['id'], 'kind' => (string)$s['kind'], 'target' => (string)$s['target'],
			'role' => (string)$s['role'], 'created' => (int)$s['created_at'],
		], $this->store->shares($deckId));
	}

	public function addShare(int $deckId, string $kind, string $target, string $role): array {
		if (!$this->access->isOwner($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		if (!in_array($kind, ['user', 'group'], true) || !in_array($role, ['learn', 'edit'], true) || $target === '') {
			throw new \RuntimeException('invalid_share');
		}
		$this->store->insertShare($deckId, $kind, $target, $role, $this->access->uid());
		return $this->shares($deckId);
	}

	public function deleteShare(int $shareId): void {
		$share = $this->store->share($shareId);
		if ($share === null || !$this->access->isOwner((int)$share['deck_id'])) {
			throw new \RuntimeException('forbidden');
		}
		$this->store->deleteShare($shareId);
	}
}
