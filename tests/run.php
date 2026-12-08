<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Usage: php tests/run.php [filter]
 * Exit code 0 when every assertion passes.
 */

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/stubs/ocp.php';
require_once __DIR__ . '/Service/Fakes.php';

$filter = $argv[1] ?? '';
$files = array_merge(glob(__DIR__ . '/Domain/*Test.php') ?: [], glob(__DIR__ . '/Service/*Test.php') ?: []);
sort($files);

$totalAssertions = 0;
$totalTests = 0;
$failedTests = 0;
$failedClasses = 0;

echo "\nRecall — domain tests\n";
echo str_repeat('─', 62) . "\n";

foreach ($files as $file) {
	$base = basename($file, '.php');
	if ($filter !== '' && stripos($base, $filter) === false) {
		continue;
	}
	require_once $file;
	$class = 'OCA\\Recall\\Tests\\' . (str_contains($file, '/Service/') ? 'Service' : 'Domain') . '\\' . $base;
	if (!class_exists($class)) {
		echo "  ! $base: class not found\n";
		$failedClasses++;
		continue;
	}
	/** @var \OCA\Recall\Tests\TestCase $case */
	$case = new $class();
	$run = $case->run();
	$classFailed = 0;
	foreach ($run['results'] as $name => $result) {
		$totalTests++;
		$totalAssertions += $result['assertions'];
		if ($result['failures'] === []) {
			printf("  ✓ %s::%s (%d)\n", $base, $name, $result['assertions']);
			continue;
		}
		$classFailed++;
		$failedTests++;
		printf("  ✗ %s::%s\n", $base, $name);
		foreach ($result['failures'] as $failure) {
			echo "      $failure\n";
		}
	}
	if ($classFailed === 0) {
		echo "  → $base ok\n";
	} else {
		$failedClasses++;
	}
}

echo str_repeat('─', 62) . "\n";
printf("%d tests, %d assertions, %d failed tests\n", $totalTests, $totalAssertions, $failedTests);

if ($failedTests > 0 || $failedClasses > 0 || $totalTests === 0) {
	echo "FAIL\n";
	exit(1);
}
echo "PASS\n";
exit(0);
