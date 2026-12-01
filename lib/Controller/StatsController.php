<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Service\Statistics;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\DataDownloadResponse;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

class StatsController extends Controller {
	use ApiTrait;

	public function __construct(IRequest $request, private Statistics $stats) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function me(): JSONResponse {
		return $this->respond(fn (): array => $this->stats->me());
	}

	#[NoAdminRequired]
	public function deck(int $id): JSONResponse {
		return $this->respond(fn (): array => $this->stats->deck($id));
	}

	#[NoAdminRequired]
	public function classCsv(int $id): DataDownloadResponse|JSONResponse {
		try {
			$csv = $this->stats->classCsv($id);
			return new DataDownloadResponse($csv, 'recall-class-' . $id . '.csv', 'text/csv; charset=utf-8');
		} catch (\RuntimeException $e) {
			return new JSONResponse(['error' => $e->getMessage()], 403);
		}
	}
}
