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
use OCP\AppFramework\Http\Attribute\PublicPage;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\IConfig;
use OCP\IRequest;
use OCP\IURLGenerator;
use OCP\IUserSession;
use OCP\Util;

class PageController extends Controller {
	public function __construct(
		IRequest $request,
		private IUserSession $userSession,
		private IConfig $config,
		private IURLGenerator $url,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	#[NoCSRFRequired]
	public function index(): TemplateResponse {
		foreach (['rc-i18n', 'rc-core', 'rc-charts', 'rc-review', 'rc-fun', 'rc-qr', 'rc-live', 'rc-pwa', 'rc-games', 'rc-school', 'rc-templates', 'rc-classes', 'rc-import', 'rc-app'] as $s) {
			Util::addScript(Application::APP_ID, $s);
		}
		Util::addStyle(Application::APP_ID, 'recall');
		Util::addStyle(Application::APP_ID, 'fun');
		Util::addStyle(Application::APP_ID, 'school');
		Util::addStyle(Application::APP_ID, 'pwa');
		Util::addStyle(Application::APP_ID, 'qr');
		Util::addStyle(Application::APP_ID, 'live');
		Util::addHeader('link', ['rel' => 'manifest', 'href' => $this->url->linkToRoute('recall.page.asset', ['file' => 'manifest.webmanifest'])]);
		Util::addHeader('link', ['rel' => 'apple-touch-icon', 'href' => $this->url->linkToRoute('recall.page.asset', ['file' => 'icon-180.png'])]);
		Util::addHeader('meta', ['name' => 'theme-color', 'content' => '#0d9488']);
		Util::addHeader('meta', ['name' => 'apple-mobile-web-app-capable', 'content' => 'yes']);
		Util::addHeader('meta', ['name' => 'mobile-web-app-capable', 'content' => 'yes']);
		Util::addHeader('meta', ['name' => 'apple-mobile-web-app-status-bar-style', 'content' => 'black-translucent']);
		Util::addHeader('meta', ['name' => 'apple-mobile-web-app-title', 'content' => 'Recall']);
		$user = $this->userSession->getUser();
		$uid = $user?->getUID() ?? '';
		$lang = $user !== null ? $this->config->getUserValue($uid, 'core', 'lang', 'de') : 'de';
		$lang = strtolower(substr($lang, 0, 2));
		if (!in_array($lang, ['de', 'en', 'it'], true)) {
			$lang = 'de';
		}
		return new TemplateResponse(Application::APP_ID, 'main', [
			'apiBase' => $this->url->linkToRoute('recall.page.index'),
			'appBase' => $this->url->linkToRoute('recall.page.index'),
			'requestToken' => Util::callRegister(),
			'userId' => $uid,
			'lang' => $lang,
			'rcTheme' => $this->config->getUserValue($uid, 'core', 'enabledTheme', ''),
		]);
	}

	/**
	 * Serves the PWA manifest, the service worker and the icons from the app root.
	 * The service worker must be reachable from the app scope, not from /js/.
	 */
	#[PublicPage]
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
		$body = (string)file_get_contents($path);
		if ($file === 'manifest.webmanifest') {
			/* the manifest must carry the real app base (subfolder / index.php installs) */
			$body = str_replace('{BASE}', $this->url->linkToRoute('recall.page.index'), $body);
		}
		$response = new DataDisplayResponse($body, 200, ['Content-Type' => $mime]);
		if ($file !== 'sw.js') {
			$response->addHeader('Cache-Control', 'public, max-age=3600');
		}
		if ($file === 'sw.js') {
			$response->addHeader('Cache-Control', 'no-cache');
			$response->addHeader('Service-Worker-Allowed', $this->url->linkToRoute('recall.page.index'));
		}
		return $response;
	}
}
