<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests;

/** Minimal assertion base class: no PHPUnit, no composer, runs on any PHP 8.1. */
abstract class TestCase {
	protected int $assertions = 0;
	/** @var string[] */
	protected array $failures = [];

	/** @return array<string,callable> test name => closure */
	abstract public function tests(): array;

	public function run(): array {
		$before = $this->assertions;
		foreach ($this->tests() as $name => $test) {
			$this->failures = [];
			$localBefore = $this->assertions;
			try {
				$test();
			} catch (\Throwable $e) {
				$this->failures[] = sprintf('%s: %s (%s:%d)', get_class($e), $e->getMessage(), $e->getFile(), $e->getLine());
			}
			$this->results[$name] = [
				'assertions' => $this->assertions - $localBefore,
				'failures' => $this->failures,
			];
		}
		return ['assertions' => $this->assertions - $before, 'results' => $this->results];
	}

	/** @var array<string,array{assertions:int,failures:string[]}> */
	private array $results = [];

	public function assertTrue(mixed $value, string $message = ''): void {
		$this->assertions++;
		if ($value !== true) {
			$this->failures[] = $message !== '' ? $message : 'expected true, got ' . var_export($value, true);
		}
	}

	public function assertFalse(mixed $value, string $message = ''): void {
		$this->assertions++;
		if ($value !== false) {
			$this->failures[] = $message !== '' ? $message : 'expected false, got ' . var_export($value, true);
		}
	}

	public function assertSame(mixed $expected, mixed $actual, string $message = ''): void {
		$this->assertions++;
		if ($expected !== $actual) {
			$this->failures[] = ($message !== '' ? $message . ': ' : '')
				. 'expected ' . var_export($expected, true) . ', got ' . var_export($actual, true);
		}
	}

	public function assertEqualsWithDelta(float $expected, float $actual, float $delta, string $message = ''): void {
		$this->assertions++;
		if (!is_finite($actual) || abs($expected - $actual) > $delta) {
			$this->failures[] = ($message !== '' ? $message . ': ' : '')
				. sprintf('expected %.6f ± %.6f, got %.6f', $expected, $delta, $actual);
		}
	}

	public function assertGreaterThan(float $limit, float $actual, string $message = ''): void {
		$this->assertions++;
		if (!($actual > $limit)) {
			$this->failures[] = ($message !== '' ? $message . ': ' : '') . sprintf('expected > %.4f, got %.4f', $limit, $actual);
		}
	}

	public function assertLessThan(float $limit, float $actual, string $message = ''): void {
		$this->assertions++;
		if (!($actual < $limit)) {
			$this->failures[] = ($message !== '' ? $message . ': ' : '') . sprintf('expected < %.4f, got %.4f', $limit, $actual);
		}
	}

	public function assertCount(int $expected, array $actual, string $message = ''): void {
		$this->assertions++;
		if (count($actual) !== $expected) {
			$this->failures[] = ($message !== '' ? $message . ': ' : '') . 'expected ' . $expected . ' items, got ' . count($actual);
		}
	}

	public function assertContains(mixed $needle, array $haystack, string $message = ''): void {
		$this->assertions++;
		if (!in_array($needle, $haystack, true)) {
			$this->failures[] = ($message !== '' ? $message . ': ' : '') . 'missing ' . var_export($needle, true);
		}
	}

	public function assertArrayHasKey(string|int $key, array $array, string $message = ''): void {
		$this->assertions++;
		if (!array_key_exists($key, $array)) {
			$this->failures[] = ($message !== '' ? $message . ': ' : '') . 'missing key ' . $key;
		}
	}

	public function assertThrows(callable $fn, string $message = ''): void {
		$this->assertions++;
		try {
			$fn();
		} catch (\Throwable) {
			return;
		}
		$this->failures[] = ($message !== '' ? $message : 'expected an exception');
	}
}
