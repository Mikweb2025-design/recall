<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Http;

use OCP\AppFramework\Http;
use OCP\AppFramework\Http\EmptyContentSecurityPolicy;
use OCP\AppFramework\Http\EmptyFeaturePolicy;
use OCP\AppFramework\Http\Response;

/**
 * A complete HTML document that bypasses the Nextcloud layout: no core JavaScript (so no
 * "unsupported browser" wall on older phones), no theming head, our own manifest and CSP.
 */
class StandalonePageResponse extends Response {
	public function __construct(private string $html, string $csp) {
		parent::__construct(Http::STATUS_OK);
		$this->setContentSecurityPolicy(new EmptyContentSecurityPolicy());
		$this->setFeaturePolicy(new EmptyFeaturePolicy());
		$this->addHeader('Content-Type', 'text/html; charset=utf-8');
		$this->addHeader('Content-Security-Policy', $csp);
		$this->addHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
		$this->addHeader('Referrer-Policy', 'same-origin');
		$this->addHeader('X-Content-Type-Options', 'nosniff');
		$this->addHeader('Cache-Control', 'no-store');
	}

	/** Permissions-Policy replaces the legacy Feature-Policy header that Nextcloud adds; sending both makes browsers warn. */
	public function getHeaders(): array {
		$h = parent::getHeaders();
		unset($h['Feature-Policy']);
		return $h;
	}

	public function render(): string {
		return $this->html;
	}
}
