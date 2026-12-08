<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Service\Decks;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IGroupManager;
use OCP\IRequest;
use OCP\IUserManager;

class ShareController extends Controller {
	use ApiTrait;

	public function __construct(
		IRequest $request,
		private Decks $decks,
		private IUserManager $users,
		private IGroupManager $groups,
		private \OCA\Recall\Service\Roles $roles,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function list(int $id): JSONResponse {
		return $this->respond(fn (): array => $this->decks->shares($id));
	}

	#[NoAdminRequired]
	public function create(int $id): JSONResponse {
		$params = $this->request->getParams();
		return $this->respond(function () use ($id, $params): array {
			$this->roles->require('share');
			$kind = (string)($params['kind'] ?? '');
			$target = (string)($params['target'] ?? '');
			if ($kind === 'user' && ($target === '' || $this->users->get($target) === null)) {
				throw new \RuntimeException('invalid_share');
			}
			if ($kind === 'group' && ($target === '' || !$this->groups->groupExists($target))) {
				throw new \RuntimeException('invalid_share');
			}
			return $this->decks->addShare(
				$id,
				(string)($params['kind'] ?? ''),
				(string)($params['target'] ?? ''),
				(string)($params['role'] ?? 'learn')
			);
		}, 201);
	}

	#[NoAdminRequired]
	public function delete(int $shareId): JSONResponse {
		return $this->respond(function () use ($shareId): array {
			$this->decks->deleteShare($shareId);
			return ['ok' => true];
		});
	}

	/** Users and groups matching a typed query, for the share dialog. */
	#[NoAdminRequired]
	public function search(string $q = ''): JSONResponse {
		return $this->respond(function () use ($q): array {
			/* Looking up accounts and groups is a sharing feature: not for plain students (no user enumeration). */
			$this->roles->require('share');
			$q = trim($q);
			if (mb_strlen($q) < 1) {
				return ['users' => [], 'groups' => []];
			}
			$users = [];
			foreach ($this->users->searchDisplayName($q, 8) as $user) {
				$users[] = ['uid' => $user->getUID(), 'name' => $user->getDisplayName()];
			}
			$groups = [];
			foreach ($this->groups->search($q, 8) as $group) {
				$groups[] = ['gid' => $group->getGID(), 'name' => $group->getDisplayName()];
			}
			return ['users' => $users, 'groups' => $groups];
		});
	}
}
