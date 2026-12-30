<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCA\Recall\Domain\BlankPage;

/** Blank Page for one deck the signed-in learner may read, with their own memory states. Read only. */
class Blank {
	public const MAX_CARDS = 1200;

	public function __construct(
		private Store $store,
		private Access $access,
	) {
	}

	public function page(int $deckId, ?int $now = null): array {
		if ($deckId <= 0 || !$this->access->canRead($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		$now ??= time();
		$rows = $this->store->lensCards([$deckId], self::MAX_CARDS + 1);
		$limited = count($rows) > self::MAX_CARDS;
		$rows = array_slice($rows, 0, self::MAX_CARDS);
		$states = $this->store->statesForCards($this->access->uid(), array_map(static fn (array $c): int => (int)$c['id'], $rows));
		$cards = BlankPage::build($rows, $states, $now);

		return [
			'status' => $cards === [] ? 'nocards' : 'ok',
			'deck' => $deckId,
			'title' => (string)($this->store->deck($deckId)['title'] ?? ''),
			'edit' => $this->access->canEdit($deckId),
			'cards' => $cards,
			'cardsCut' => $limited,
		];
	}
}
