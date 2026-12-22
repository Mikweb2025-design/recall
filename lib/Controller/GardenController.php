<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Service\Garden;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

class GardenController extends Controller {
	use ApiTrait;

	public function __construct(IRequest $request, private Garden $garden) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function run(int $deck = 0): JSONResponse {
		return $this->respond(fn (): array => $this->garden->deck($deck));
	}
}
