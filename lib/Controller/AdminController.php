<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Service\Roles;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IGroupManager;
use OCP\IRequest;
use OCP\IUserManager;

/** Role administration (Nextcloud admins only, except /api/me). */
class AdminController extends Controller {
	use ApiTrait;

	public function __construct(
		IRequest $request,
		private Roles $roles,
		private IGroupManager $groups,
		private IUserManager $users,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	/** Role and permissions of the current user; the app shapes its menus with it. */
	#[NoAdminRequired]
	public function me(): JSONResponse {
		return $this->respond(fn (): array => $this->roles->me());
	}

	public function get(): JSONResponse {
		return $this->respond(fn (): array => $this->payload($this->roles->config()));
	}

	public function save(): JSONResponse {
		return $this->respond(fn (): array => $this->payload($this->roles->save($this->request->getParams())));
	}

	public function users(string $q = ''): JSONResponse {
		return $this->respond(function () use ($q): array {
			$out = [];
			foreach ($this->users->searchDisplayName(trim($q), 12) as $u) {
				$out[] = ['uid' => $u->getUID(), 'name' => $u->getDisplayName()];
			}
			return ['users' => $out];
		});
	}

	private function payload(array $cfg): array {
		$groups = [];
		foreach ($this->groups->search('', 200) as $g) {
			$groups[] = ['gid' => $g->getGID(), 'name' => $g->getDisplayName(), 'count' => $g->count()];
		}
		usort($groups, static fn ($a, $b) => strcasecmp($a['name'], $b['name']));
		$teachers = [];
		foreach ($cfg['teacherUsers'] as $uid) {
			$u = $this->users->get($uid);
			$teachers[$uid] = ['uid' => $uid, 'name' => $u?->getDisplayName() ?? $uid, 'via' => 'user'];
		}
		foreach ($cfg['teacherGroups'] as $gid) {
			$g = $this->groups->get($gid);
			if ($g === null) {
				continue;
			}
			foreach (array_slice($g->getUsers(), 0, 300) as $u) {
				$teachers[$u->getUID()] ??= ['uid' => $u->getUID(), 'name' => $u->getDisplayName(), 'via' => $gid];
			}
		}
		$students = 0;
		foreach ($cfg['studentGroups'] as $gid) {
			$students += (int)$this->groups->get($gid)?->count();
		}
		return ['config' => $cfg, 'groups' => $groups, 'teachers' => array_values($teachers), 'studentCount' => $students];
	}
}
