<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\IRequest;
use OCP\Util;

class PageController extends Controller {
	public function __construct(IRequest $request) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	#[NoCSRFRequired]
	public function index(): TemplateResponse {
		foreach (['rc-i18n', 'rc-core', 'rc-charts', 'rc-review', 'rc-app'] as $s) {
			Util::addScript(Application::APP_ID, $s);
		}
		Util::addStyle(Application::APP_ID, 'recall');
		return new TemplateResponse(Application::APP_ID, 'main');
	}

	/**
	 * Serves the PWA manifest, the service worker and the icons from the app root.
	 * The service worker must be reachable from the app scope, not from /js/.
	 */
	#[NoAdminRequired]
	#[NoCSRFRequired]
	public function asset(string $file): DataDisplayResponse {
		$allowed = [
			'manifest.webmanifest' => ['application/manifest+json', 'manifest.webmanifest'],
			'sw.js' => ['application/javascript', 'sw.js'],
			'icon-180.png' => ['image/png', 'icon-180.png'],
			'icon-192.png' => ['image/png', 'icon-192.png'],
			'icon-512.png' => ['image/png', 'icon-512.png'],
		];
		if (!isset($allowed[$file])) {
			return new DataDisplayResponse('not found', 404);
		}
		[$mime, $name] = $allowed[$file];
		$path = __DIR__ . '/../../img/' . $name;
		if ($file === 'sw.js') {
			$path = __DIR__ . '/../../js/sw.js';
		}
		if (!is_file($path)) {
			return new DataDisplayResponse('not found', 404);
		}
		$response = new DataDisplayResponse((string)file_get_contents($path), 200);
		$response->addHeader('Content-Type', $mime);
		if ($file === 'sw.js') {
			$response->addHeader('Cache-Control', 'no-cache');
			$response->addHeader('Service-Worker-Allowed', \OCP\Util::linkToRoute('recall.page.index'));
		}
		return $response;
	}
}
