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
use OCP\IRequest;

class CardController extends Controller {
	use ApiTrait;

	public function __construct(IRequest $request, private Decks $decks) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function list(int $id, string $q = ''): JSONResponse {
		return $this->respond(fn (): array => $this->decks->cards($id, $q));
	}

	#[NoAdminRequired]
	public function create(int $id): JSONResponse {
		$params = $this->request->getParams();
		return $this->respond(function () use ($id, $params): array {
			if (isset($params['bulk']) && is_string($params['bulk']) && trim($params['bulk']) !== '') {
				return $this->decks->addBulk($id, $params['bulk']);
			}
			if (isset($params['csv']) && is_string($params['csv']) && trim($params['csv']) !== '') {
				return $this->decks->importCsv($id, $params['csv']);
			}
			$cardId = $this->decks->addCard($id, $params);
			if ($cardId === null) {
				throw new \RuntimeException('duplicate_card');
			}
			return ['ok' => true, 'id' => $cardId];
		}, 201);
	}

	#[NoAdminRequired]
	public function update(int $cardId): JSONResponse {
		return $this->respond(function () use ($cardId): array {
			$this->decks->updateCard($cardId, $this->request->getParams());
			return ['ok' => true];
		});
	}

	#[NoAdminRequired]
	public function delete(int $cardId): JSONResponse {
		return $this->respond(function () use ($cardId): array {
			$this->decks->deleteCard($cardId);
			return ['ok' => true];
		});
	}

	#[NoAdminRequired]
	public function suspend(int $cardId): JSONResponse {
		$suspended = (bool)($this->request->getParam('suspended') ?? true);
		return $this->respond(function () use ($cardId, $suspended): array {
			$this->decks->suspendCard($cardId, $suspended);
			return ['ok' => true, 'suspended' => $suspended];
		});
	}
}
