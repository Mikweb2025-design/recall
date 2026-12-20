<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Db\Store;
use OCA\Recall\Domain\DeckDoctor;
use OCA\Recall\Service\Access;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

class DoctorController extends Controller {
	use ApiTrait;

	public function __construct(
		IRequest $request,
		private Access $access,
		private Store $store,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function run(int $deck = 0): JSONResponse {
		return $this->respond(function () use ($deck): array {
			if ($deck <= 0 || !$this->access->canRead($deck)) {
				throw new \RuntimeException('forbidden');
			}
			$row = $this->store->deck($deck);
			if ($row === null || ($row['deleted_at'] ?? null) !== null) {
				throw new \RuntimeException('forbidden');
			}
			$uid = $this->access->uid();
			$states = $this->store->statesForDeck($uid, $deck);
			$cards = [];
			foreach ($this->store->cards($deck, '', 1000) as $c) {
				$id = (int)$c['id'];
				$s = $states[$id] ?? null;
				$cards[] = [
					'id' => $id,
					'front' => (string)$c['front'],
					'back' => (string)$c['back'],
					'suspended' => $s !== null && !empty($s['suspended']),
				];
			}
			$clean = [];
			foreach ($states as $id => $s) {
				$clean[(int)$id] = [
					'reps' => (int)$s['reps'],
					'lapses' => (int)$s['lapses'],
					'phase' => (int)$s['phase'],
					'difficulty' => (float)$s['difficulty'],
				];
			}
			$out = DeckDoctor::diagnose($cards, $clean, time());
			$out['deckId'] = $deck;
			$out['title'] = (string)$row['title'];
			return $out;
		});
	}
}
