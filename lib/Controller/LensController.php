<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Service\Lens;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\UserRateLimit;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

class LensController extends Controller {
	use ApiTrait;

	public function __construct(IRequest $request, private Lens $lens) {
		parent::__construct(Application::APP_ID, $request);
	}

	/** POST (with CSRF token), so that the text never appears in a URL or an access log. */
	#[NoAdminRequired]
	#[UserRateLimit(limit: 120, period: 60)]
	public function run(string $text = '', int $deck = 0): JSONResponse {
		return $this->respond(fn (): array => $this->lens->analyze($text, $deck));
	}
}
