<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Loads the pure domain classes without a Nextcloud server.
 * Services, controllers and migrations are never loaded here: they need OCP.
 */

error_reporting(E_ALL);
ini_set('display_errors', '1');

spl_autoload_register(static function (string $class): void {
	$prefix = 'OCA\\Recall\\';
	if (!str_starts_with($class, $prefix)) {
		return;
	}
	$relative = str_replace('\\', '/', substr($class, strlen($prefix)));
	$file = dirname(__DIR__) . '/lib/' . $relative . '.php';
	if (is_file($file)) {
		require_once $file;
	}
});

require_once __DIR__ . '/TestCase.php';
