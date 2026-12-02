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

class DeckController extends Controller {
	use ApiTrait;

	public function __construct(IRequest $request, private Decks $decks, private \OCA\Recall\Service\Roles $roles) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function list(): JSONResponse {
		return $this->respond(fn (): array => $this->decks->list());
	}

	#[NoAdminRequired]
	public function get(int $id): JSONResponse {
		return $this->respond(fn (): array => $this->decks->get($id));
	}

	#[NoAdminRequired]
	public function create(): JSONResponse {
		return $this->respond(function (): array {
			$this->roles->require('createDecks');
			return $this->decks->create($this->request->getParams());
		}, 201);
	}

	#[NoAdminRequired]
	public function update(int $id): JSONResponse {
		return $this->respond(fn (): array => $this->decks->update($id, $this->request->getParams()));
	}

	#[NoAdminRequired]
	public function delete(int $id): JSONResponse {
		return $this->respond(function () use ($id): array {
			$this->decks->delete($id);
			return ['ok' => true];
		});
	}

	#[NoAdminRequired]
	public function restore(int $id): JSONResponse {
		return $this->respond(fn (): array => $this->decks->restore($id));
	}
}
