<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Db\Store;
use OCA\Recall\Domain\ExamRunway;
use OCA\Recall\Service\Access;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

class ExamController extends Controller {
	use ApiTrait;

	public function __construct(
		IRequest $request,
		private Access $access,
		private Store $store,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function run(int $deck = 0, string $date = '', float $retention = 0.9): JSONResponse {
		return $this->respond(function () use ($deck, $date, $retention): array {
			if ($deck <= 0 || !$this->access->canRead($deck)) {
				throw new \RuntimeException('forbidden');
			}
			$row = $this->store->deck($deck);
			if ($row === null || ($row['deleted_at'] ?? null) !== null) {
				throw new \RuntimeException('forbidden');
			}
			$dt = \DateTimeImmutable::createFromFormat('!Y-m-d', $date, new \DateTimeZone('UTC'));
			if ($dt === false) {
				return ['status' => 'invalid', 'deckId' => $deck, 'title' => (string)$row['title']];
			}
			$targetTs = $dt->setTime(8, 0, 0)->getTimestamp();
			$uid = $this->access->uid();
			$states = [];
			foreach ($this->store->statesForDeck($uid, $deck) as $s) {
				if (!empty($s['suspended'])) {
					continue;
				}
				$states[] = [
					'stability' => (float)$s['stability'],
					'difficulty' => (float)$s['difficulty'],
					'reps' => (int)$s['reps'],
					'lapses' => (int)$s['lapses'],
					'phase' => (int)$s['phase'],
					'lastReview' => $s['last_review'] !== null ? (int)$s['last_review'] : null,
					'dueAt' => (int)$s['due_at'],
				];
			}
			$plan = ExamRunway::plan($states, $this->store->cardCount($deck), time(), $targetTs, $retention);
			$plan['deckId'] = $deck;
			$plan['title'] = (string)$row['title'];
			$plan['date'] = $dt->format('Y-m-d');
			return $plan;
		});
	}
}
