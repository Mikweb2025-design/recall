<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Service\Live;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

class LiveController extends Controller {
	use ApiTrait;

	public function __construct(IRequest $request, private Live $live, private \OCA\Recall\Service\Roles $roles) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function create(): JSONResponse {
		return $this->respond(function (): array {
			$this->roles->require('liveHost');
			return $this->live->create($this->request->getParams());
		}, 201);
	}

	#[NoAdminRequired]
	public function get(string $code): JSONResponse {
		return $this->respond(fn (): array => $this->live->get($code, (bool)$this->request->getParam('play')));
	}

	#[NoAdminRequired]
	public function join(string $code): JSONResponse {
		return $this->respond(fn (): array => $this->live->join($code, (string)($this->request->getParam('nick') ?? ''), (bool)$this->request->getParam('play')));
	}

	#[NoAdminRequired]
	public function answer(string $code): JSONResponse {
		return $this->respond(fn (): array => $this->live->answer($code, $this->request->getParam('choice'), (bool)$this->request->getParam('play')));
	}

	#[NoAdminRequired]
	public function next(string $code): JSONResponse {
		return $this->respond(fn (): array => $this->live->next($code));
	}

	#[NoAdminRequired]
	public function end(string $code): JSONResponse {
		return $this->respond(fn (): array => $this->live->end($code));
	}
}
