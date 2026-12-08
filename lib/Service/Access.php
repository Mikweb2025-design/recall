<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCP\IGroupManager;
use OCP\IUserSession;

/** Central permission check: nothing else decides who may read or write a deck. */
class Access {
	public const OWNER = 'owner';
	public const EDIT = 'edit';
	public const LEARN = 'learn';
	public const NONE = 'none';

	public function __construct(
		private Store $store,
		private IGroupManager $groups,
		private IUserSession $session,
	) {
	}

	public function uid(): string {
		return (string)($this->session->getUser()?->getUID() ?? '');
	}

	/** @return string[] */
	public function groupsOf(string $uid): array {
		return $this->groups->getUserGroupIds($this->session->getUser()) ?: [];
	}

	public function role(int $deckId): string {
		$deck = $this->store->deck($deckId);
		if ($deck === null || $deck['deleted_at'] !== null) {
			return self::NONE;
		}
		$uid = $this->uid();
		if ((string)$deck['uid'] === $uid) {
			return self::OWNER;
		}
		$shared = $this->store->roleForDeck($deckId, $uid, $this->groupsOf($uid));
		return $shared === 'edit' ? self::EDIT : ($shared === 'learn' ? self::LEARN : self::NONE);
	}

	public function canRead(int $deckId): bool {
		return $this->role($deckId) !== self::NONE;
	}

	public function canEdit(int $deckId): bool {
		$r = $this->role($deckId);
		return $r === self::OWNER || $r === self::EDIT;
	}

	public function isOwner(int $deckId): bool {
		return $this->role($deckId) === self::OWNER;
	}

	/** @return string[] deck ids readable by the current user */
	public function readableDeckIds(): array {
		$uid = $this->uid();
		$ids = [];
		foreach ($this->store->ownedDecks($uid) as $d) {
			$ids[] = (int)$d['id'];
		}
		foreach ($this->store->sharedDeckIds($uid, $this->groupsOf($uid)) as $id) {
			$deck = $this->store->deck((int)$id);
			if ($deck !== null && $deck['deleted_at'] === null) {
				$ids[] = (int)$id;
			}
		}
		return array_values(array_unique($ids));
	}
}
