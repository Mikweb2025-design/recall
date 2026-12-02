<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCP\IConfig;
use OCP\IGroupManager;
use OCP\IUserSession;

/**
 * Who is a teacher and what students may do. The Nextcloud admin decides:
 * teacher groups and teacher accounts, plus a set of student permissions.
 * In "open" mode everyone can call themselves a teacher in their own profile.
 */
class Roles {
	public const PERMS = ['createDecks', 'import', 'share', 'games', 'liveHost', 'printQuiz'];
	private const DEFAULT_STUDENT = ['createDecks' => true, 'import' => false, 'share' => false, 'games' => true, 'liveHost' => false, 'printQuiz' => false];

	public function __construct(
		private IConfig $config,
		private IGroupManager $groups,
		private IUserSession $session,
		private Store $store,
	) {
	}

	public function config(): array {
		$raw = json_decode($this->config->getAppValue('recall', 'roles', ''), true);
		$raw = is_array($raw) ? $raw : [];
		$student = self::DEFAULT_STUDENT;
		foreach (self::PERMS as $p) {
			if (isset($raw['student'][$p])) {
				$student[$p] = (bool)$raw['student'][$p];
			}
		}
		return [
			'mode' => ($raw['mode'] ?? 'managed') === 'open' ? 'open' : 'managed',
			'adminsAreTeachers' => (bool)($raw['adminsAreTeachers'] ?? true),
			'teacherGroups' => array_values(array_filter(array_map('strval', (array)($raw['teacherGroups'] ?? [])))),
			'teacherUsers' => array_values(array_filter(array_map('strval', (array)($raw['teacherUsers'] ?? [])))),
			'studentGroups' => array_values(array_filter(array_map('strval', (array)($raw['studentGroups'] ?? [])))),
			'student' => $student,
		];
	}

	public function save(array $in): array {
		$groupOk = fn (string $g): bool => strlen($g) <= 64 && $this->groups->groupExists($g);
		$cfg = [
			'mode' => ($in['mode'] ?? 'managed') === 'open' ? 'open' : 'managed',
			'adminsAreTeachers' => (bool)($in['adminsAreTeachers'] ?? true),
			'teacherGroups' => array_values(array_unique(array_filter(array_map('strval', (array)($in['teacherGroups'] ?? [])), $groupOk))),
			'teacherUsers' => array_values(array_unique(array_filter(array_map('strval', (array)($in['teacherUsers'] ?? [])), static fn ($u) => $u !== '' && strlen($u) <= 64))),
			'studentGroups' => array_values(array_unique(array_filter(array_map('strval', (array)($in['studentGroups'] ?? [])), $groupOk))),
			'student' => [],
		];
		foreach (self::PERMS as $p) {
			$cfg['student'][$p] = (bool)($in['student'][$p] ?? self::DEFAULT_STUDENT[$p]);
		}
		$this->config->setAppValue('recall', 'roles', json_encode($cfg) ?: '{}');
		return $this->config();
	}

	public function uid(): string {
		return (string)($this->session->getUser()?->getUID() ?? '');
	}

	public function isAdmin(string $uid): bool {
		return $uid !== '' && $this->groups->isAdmin($uid);
	}

	public function isTeacher(string $uid): bool {
		if ($uid === '') {
			return false;
		}
		$c = $this->config();
		if ($c['adminsAreTeachers'] && $this->isAdmin($uid)) {
			return true;
		}
		if (in_array($uid, $c['teacherUsers'], true)) {
			return true;
		}
		$user = $this->session->getUser();
		$mine = $user !== null && $user->getUID() === $uid ? $this->groups->getUserGroupIds($user) : [];
		if (array_intersect($mine, $c['teacherGroups']) !== []) {
			return true;
		}
		if ($c['mode'] === 'open') {
			return (string)($this->store->settings($uid)['role'] ?? '') === 'teacher';
		}
		return false;
	}

	/** @return array<string,bool> */
	public function perms(string $uid): array {
		if ($this->isTeacher($uid)) {
			return array_fill_keys(self::PERMS, true) + ['classes' => true];
		}
		return $this->config()['student'] + ['classes' => false];
	}

	public function can(string $perm): bool {
		return (bool)($this->perms($this->uid())[$perm] ?? false);
	}

	/** Throws a 403 for a missing permission. */
	public function require(string $perm): void {
		if (!$this->can($perm)) {
			throw new \RuntimeException('forbidden_role');
		}
	}

	public function me(): array {
		$uid = $this->uid();
		$c = $this->config();
		return [
			'uid' => $uid,
			'role' => $this->isTeacher($uid) ? 'teacher' : 'student',
			'isAdmin' => $this->isAdmin($uid),
			'mode' => $c['mode'],
			'perms' => $this->perms($uid),
		];
	}
}
