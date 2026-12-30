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
use OCA\Recall\Http\StandalonePageResponse;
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
	public function index(): StandalonePageResponse {
		$user = $this->userSession->getUser();
		$uid = $user?->getUID() ?? '';
		$fallback = (string)$this->config->getSystemValue('default_language', 'en');
		$lang = $user !== null ? $this->config->getUserValue($uid, 'core', 'lang', $fallback) : $fallback;
		$lang = strtolower(substr($lang, 0, 2));
		if (!in_array($lang, ['de', 'en', 'it'], true)) {
			$lang = 'en';
		}
		$e = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
		$app = Application::APP_ID;
		$v = $this->assetVersion();
		$file = fn (string $dir, string $n, string $ext): string => $this->url->linkTo($app, $dir . '/' . $n . '.' . $ext) . '?v=' . $v;
		$base = $this->url->linkToRoute('recall.page.index');
		$asset = fn (string $f): string => $this->url->linkToRoute('recall.page.asset', ['file' => $f]);
		$home = $this->url->linkToRoute('dashboard.dashboard.index');
		$root = rtrim($this->url->getWebroot(), '/');

		$css = '';
		foreach (['standalone', 'recall', 'fun', 'school', 'pwa', 'qr', 'live', 'exam', 'doctor', 'garden', 'clock', 'lens', 'twins', 'blank', 'polish'] as $n) {
			$css .= '<link rel="stylesheet" href="' . $e($file('css', $n, 'css')) . '">' . "\n";
		}
		$js = '';
		foreach (['rc-boot', 'rc-i18n', 'rc-core', 'rc-charts', 'rc-review', 'rc-fun', 'rc-qr', 'rc-live', 'rc-livebuilder', 'rc-pwa', 'rc-games', 'rc-school', 'rc-library', 'rc-templates', 'rc-classes', 'rc-import', 'rc-extras', 'rc-roles', 'rc-exam', 'rc-doctor', 'rc-garden-art', 'rc-garden', 'rc-clock', 'rc-lens', 'rc-twins', 'rc-blank', 'rc-app'] as $n) {
			$js .= '<script src="' . $e($file('js', $n, 'js')) . '"></script>' . "\n";
		}
		$html = '<!doctype html><html lang="' . $e($lang) . '"><head><meta charset="utf-8">'
			. '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
			. '<meta name="color-scheme" content="light dark"><meta name="theme-color" content="#0d9488">'
			. '<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">'
			. '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Recall">'
			. '<meta name="referrer" content="same-origin"><title>Recall</title>'
			. '<link rel="manifest" href="' . $e($asset('manifest.webmanifest')) . '">'
			. '<link rel="icon" type="image/png" href="' . $e($asset('icon-192.png')) . '">'
			. '<link rel="apple-touch-icon" href="' . $e($asset('icon-180.png')) . '">'
			. $css . '</head><body class="rc-standalone">'
			. '<div id="rc-root" class="rc-root" data-api-base="' . $e($base) . '" data-request-token="' . $e(Util::callRegister()) . '"'
			. ' data-user="' . $e($uid) . '" data-lang="' . $e($lang) . '" data-home="' . $e($home) . '" data-root="' . $e($root) . '"></div>'
			. '<div id="recall-loading" class="rc-boot" aria-hidden="true"><span class="rc-boot-logo" aria-hidden="true"><i></i><i></i></span><span class="rc-boot-text">Recall</span></div>'
			. '<noscript><p style="padding:24px;font-family:system-ui">Recall needs JavaScript.</p></noscript>'
			. $js . '</body></html>';

		$csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; "
			. "connect-src 'self'; media-src 'self' data: blob:; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
		return new StandalonePageResponse($html, $csp);
	}

	/** Changes whenever a script or stylesheet changes (cache busting for browsers and the service worker). */
	private function assetVersion(): string {
		$root = dirname(__DIR__, 2);
		$m = [];
		foreach (array_merge(glob($root . '/js/*.js') ?: [], glob($root . '/css/*.css') ?: []) as $f) {
			$m[] = basename($f) . filemtime($f) . filesize($f);
		}
		return substr(md5(implode('|', $m)), 0, 10);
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
			/* The worker inherits this CSP: Nextcloud's default (default-src 'none') would block every fetch inside it. */
			$csp = new \OCP\AppFramework\Http\EmptyContentSecurityPolicy();
			$csp->addAllowedConnectDomain("'self'");
			$response->setContentSecurityPolicy($csp);
		}
		return $response;
	}
}
