<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Service\Reviews;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

class ReviewController extends Controller {
	use ApiTrait;

	public function __construct(IRequest $request, private Reviews $reviews) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function next(?int $deck = null, ?int $cram = null, ?int $exclude = null, string $focus = '', ?int $card = null): JSONResponse {
		return $this->respond(fn (): array => $this->reviews->next(
			$deck && $deck > 0 ? $deck : null,
			$cram === 1,
			$exclude && $exclude > 0 ? $exclude : null,
			$card && $card > 0 ? 'card' : $focus,
			$card && $card > 0 ? $card : null
		));
	}

	#[NoAdminRequired]
	public function answer(): JSONResponse {
		return $this->respond(fn (): array => $this->reviews->answer($this->request->getParams()));
	}

	#[NoAdminRequired]
	public function summary(?int $deck = null): JSONResponse {
		return $this->respond(fn (): array => $this->reviews->summary($deck && $deck > 0 ? $deck : null));
	}
}
