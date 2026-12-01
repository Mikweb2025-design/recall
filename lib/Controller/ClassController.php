<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Db\Store;
use OCA\Recall\Domain\Validator;
use OCA\Recall\Service\Access;
use OCA\Recall\Service\Decks;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IGroupManager;
use OCP\IRequest;

/**
 * Klassen: a teacher's class (school type, grade, subject, Nextcloud group of students),
 * its study plan (topics) and the decks assigned to it.
 */
class ClassController extends Controller {
	use ApiTrait;

	public function __construct(
		IRequest $request,
		private Store $store,
		private Access $access,
		private Decks $decks,
		private IGroupManager $groups,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function list(): JSONResponse {
		return $this->respond(function (): array {
			$out = [];
			foreach ($this->store->classesOf($this->access->uid()) as $row) {
				$out[] = $this->summary($row);
			}
			return ['classes' => $out];
		});
	}

	#[NoAdminRequired]
	public function get(int $id): JSONResponse {
		return $this->respond(fn (): array => $this->full($this->mine($id)));
	}

	#[NoAdminRequired]
	public function create(): JSONResponse {
		return $this->respond(function (): array {
			$id = $this->store->saveClass(null, $this->access->uid(), $this->clean($this->request->getParams(), null));
			return $this->full($this->mine($id));
		}, 201);
	}

	#[NoAdminRequired]
	public function update(int $id): JSONResponse {
		return $this->respond(function () use ($id): array {
			$row = $this->mine($id);
			$data = $this->clean($this->request->getParams(), $row);
			$this->store->saveClass($id, $this->access->uid(), $data);
			foreach ($this->store->decksOfClass($id) as $d) {
				if ($this->access->isOwner((int)$d['id'])) {
					$this->store->setDeckClass((int)$d['id'], $id, (int)$data['settings']['dailyLimit']);
				}
			}
			return $this->full($this->mine($id));
		});
	}

	#[NoAdminRequired]
	public function delete(int $id): JSONResponse {
		return $this->respond(function () use ($id): array {
			$this->mine($id);
			$this->store->deleteClass($id);
			return ['ok' => true];
		});
	}

	/** Puts one of the teacher's decks into the class and, if asked, shares it with the class group. */
	#[NoAdminRequired]
	public function assign(int $id): JSONResponse {
		return $this->respond(function () use ($id): array {
			$row = $this->mine($id);
			$p = $this->request->getParams();
			$deckId = (int)($p['deckId'] ?? 0);
			if (!$this->access->isOwner($deckId)) {
				throw new \RuntimeException('forbidden');
			}
			$settings = $this->settings($row);
			$this->store->setDeckClass($deckId, $id, (int)$settings['dailyLimit']);
			$shared = false;
			$gid = (string)($row['group_id'] ?? '');
			if ($gid !== '' && !empty($p['share']) && $this->groups->groupExists($gid)) {
				$this->store->insertShare($deckId, 'group', $gid, 'learn', $this->access->uid());
				$shared = true;
			}
			return ['ok' => true, 'shared' => $shared];
		});
	}

	#[NoAdminRequired]
	public function unassign(int $id): JSONResponse {
		return $this->respond(function () use ($id): array {
			$this->mine($id);
			$deckId = (int)($this->request->getParam('deckId') ?? 0);
			if (!$this->access->isOwner($deckId)) {
				throw new \RuntimeException('forbidden');
			}
			$this->store->setDeckClass($deckId, null);
			return ['ok' => true];
		});
	}

	/* ---------------------------------------------------------------- helpers */

	private function mine(int $id): array {
		$row = $this->store->classRow($id);
		if ($row === null || (string)$row['uid'] !== $this->access->uid()) {
			throw new \RuntimeException('not_found');
		}
		return $row;
	}

	private function settings(array $row): array {
		$s = json_decode((string)($row['settings'] ?? ''), true);
		$s = is_array($s) ? $s : [];
		return [
			'dailyLimit' => max(5, min(300, (int)($s['dailyLimit'] ?? 50))),
			'newPerDay' => max(0, min(100, (int)($s['newPerDay'] ?? 10))),
			'goal' => in_array($s['goal'] ?? 'steady', ['steady', 'exam', 'light'], true) ? (string)$s['goal'] : 'steady',
			'notes' => Validator::text((string)($s['notes'] ?? ''), 500),
		];
	}

	private function topics(array $row): array {
		$t = json_decode((string)($row['topics'] ?? ''), true);
		return is_array($t) ? array_values($t) : [];
	}

	private function members(string $gid): int {
		if ($gid === '' || !$this->groups->groupExists($gid)) {
			return 0;
		}
		return (int)$this->groups->get($gid)?->count();
	}

	private function summary(array $row): array {
		$decks = $this->store->decksOfClass((int)$row['id']);
		return [
			'id' => (int)$row['id'],
			'name' => (string)$row['name'],
			'schoolType' => (string)($row['school_type'] ?? ''),
			'grade' => (string)($row['grade'] ?? ''),
			'subject' => (string)($row['subject'] ?? ''),
			'groupId' => (string)($row['group_id'] ?? ''),
			'members' => $this->members((string)($row['group_id'] ?? '')),
			'examAt' => (string)($row['exam_at'] ?? ''),
			'decks' => count($decks),
			'topics' => count($this->topics($row)),
			'topicsDone' => count(array_filter($this->topics($row), static fn ($t) => !empty($t['done']))),
		];
	}

	private function full(array $row): array {
		$out = $this->summary($row);
		$out['settings'] = $this->settings($row);
		$out['topics'] = $this->topics($row);
		$out['deckList'] = [];
		foreach ($this->store->decksOfClass((int)$row['id']) as $d) {
			$shape = $this->decks->shape($d);
			$shape['learners'] = $this->store->learnerCount((int)$d['id'], time() - 7 * 86400);
			$out['deckList'][] = $shape;
		}
		return $out;
	}

	private function clean(array $p, ?array $row): array {
		$name = Validator::text((string)($p['name'] ?? ($row['name'] ?? '')), 80);
		if ($name === '') {
			throw new \RuntimeException('invalid_class');
		}
		$gid = (string)($p['groupId'] ?? ($row['group_id'] ?? ''));
		if ($gid !== '' && (strlen($gid) > 64 || !$this->groups->groupExists($gid))) {
			$gid = '';
		}
		$cur = $row === null ? [] : $this->settings($row);
		$in = is_array($p['settings'] ?? null) ? $p['settings'] : $cur;
		$topics = [];
		$rawTopics = is_array($p['topics'] ?? null) ? $p['topics'] : ($row === null ? [] : $this->topics($row));
		foreach (array_slice($rawTopics, 0, 120) as $i => $t) {
			if (!is_array($t)) {
				continue;
			}
			$title = Validator::text((string)($t['title'] ?? ''), 120);
			if ($title === '') {
				continue;
			}
			$topics[] = [
				'id' => preg_match('/^[a-z0-9]{1,16}$/i', (string)($t['id'] ?? '')) ? (string)$t['id'] : substr(md5($title . $i), 0, 8),
				'title' => $title,
				'subject' => Validator::key($t['subject'] ?? ''),
				'deckId' => isset($t['deckId']) && (int)$t['deckId'] > 0 ? (int)$t['deckId'] : null,
				'due' => Validator::date($t['due'] ?? ''),
				'done' => !empty($t['done']),
				'notes' => Validator::text((string)($t['notes'] ?? ''), 300),
			];
		}
		return [
			'name' => $name,
			'schoolType' => Validator::schoolType($p['schoolType'] ?? ($row['school_type'] ?? '')),
			'grade' => Validator::grade($p['grade'] ?? ($row['grade'] ?? '')),
			'subject' => Validator::key($p['subject'] ?? ($row['subject'] ?? '')),
			'groupId' => $gid,
			'examAt' => Validator::date($p['examAt'] ?? ($row['exam_at'] ?? '')),
			'settings' => [
				'dailyLimit' => max(5, min(300, (int)($in['dailyLimit'] ?? 50))),
				'newPerDay' => max(0, min(100, (int)($in['newPerDay'] ?? 10))),
				'goal' => in_array($in['goal'] ?? 'steady', ['steady', 'exam', 'light'], true) ? (string)$in['goal'] : 'steady',
				'notes' => Validator::text((string)($in['notes'] ?? ''), 500),
			],
			'topics' => $topics,
		];
	}
}
