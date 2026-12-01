<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Builds the GitHub-style review calendar (365 UTC days, Monday-first).
 *
 * Input is either a list of ['day' => 'YYYY-MM-DD', 'reviews' => n] rows or a
 * map of 'YYYY-MM-DD' => n. Everything is pure and timezone-stable (UTC).
 */
class Heatmap {
	public const LEVEL_THRESHOLDS = [1, 5, 10, 20];

	public static function level(int $reviews): int {
		if ($reviews <= 0) {
			return 0;
		}
		if ($reviews < self::LEVEL_THRESHOLDS[1]) {
			return 1;
		}
		if ($reviews < self::LEVEL_THRESHOLDS[2]) {
			return 2;
		}
		if ($reviews < self::LEVEL_THRESHOLDS[3]) {
			return 3;
		}
		return 4;
	}

	/**
	 * @param array<int|string, mixed> $daily
	 * @return array{
	 *   start:string,end:string,days:array<int,array{day:string,reviews:int,level:int,weekday:int,week:int}>,
	 *   weeks:array<int,array<int,array{day:string,reviews:int,level:int,weekday:int,week:int}|null>>,
	 *   months:array<int,array{key:string,label:string,week:int}>,
	 *   totals:array{reviews:int,activeDays:int,days:int,max:int},
	 *   streak:array{current:int,longest:int}
	 * }
	 */
	public static function build(array $daily, string $end = 'today', int $days = 365): array {
		$days = max(1, min(3660, $days));
		$map = self::normalizeInput($daily);

		$endDate = self::date($end === 'today' ? gmdate('Y-m-d') : $end);
		$startDate = $endDate->modify('-' . ($days - 1) . ' days');

		$outDays = [];
		$weeks = [];
		$months = [];
		$week = [];
		$weekIndex = 0;
		$seeMonth = [];
		$total = 0;
		$active = 0;
		$max = 0;

		$isoStart = (int)$startDate->format('N'); // 1 = Monday
		for ($i = 0; $i < $isoStart - 1; $i++) {
			$week[] = null;
		}

		$cursor = $startDate;
		for ($i = 0; $i < $days; $i++) {
			$day = $cursor->format('Y-m-d');
			$reviews = max(0, (int)($map[$day] ?? 0));
			$entry = [
				'day' => $day,
				'reviews' => $reviews,
				'level' => self::level($reviews),
				'weekday' => (int)$cursor->format('N'),
				'week' => $weekIndex,
			];
			$outDays[] = $entry;
			$week[] = $entry;
			$total += $reviews;
			$max = max($max, $reviews);
			if ($reviews > 0) {
				$active++;
			}

			$monthKey = $cursor->format('Y-m');
			if (!isset($seeMonth[$monthKey])) {
				$seeMonth[$monthKey] = true;
				$months[] = [
					'key' => $monthKey,
					'label' => $cursor->format('M'),
					'week' => $weekIndex,
				];
			}

			if (count($week) === 7) {
				$weeks[] = $week;
				$week = [];
				$weekIndex++;
			}
			$cursor = $cursor->modify('+1 day');
		}
		if ($week !== []) {
			while (count($week) < 7) {
				$week[] = null;
			}
			$weeks[] = $week;
		}

		$current = self::currentStreak($map, $endDate);
		$longest = Mastery::longestStreak(array_keys(array_filter($map, static fn (int $n): bool => $n > 0)));

		return [
			'start' => $startDate->format('Y-m-d'),
			'end' => $endDate->format('Y-m-d'),
			'days' => $outDays,
			'weeks' => $weeks,
			'months' => $months,
			'totals' => [
				'reviews' => $total,
				'activeDays' => $active,
				'days' => $days,
				'max' => $max,
			],
			'streak' => [
				'current' => $current,
				'longest' => $longest,
			],
		];
	}

	/** @param array<int|string, mixed> $daily @return array<string,int> */
	private static function normalizeInput(array $daily): array {
		$map = [];
		foreach ($daily as $key => $value) {
			if (is_array($value)) {
				$day = (string)($value['day'] ?? '');
				$reviews = (int)($value['reviews'] ?? 0);
			} else {
				$day = is_string($key) ? $key : '';
				$reviews = (int)$value;
			}
			if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $day)) {
				continue;
			}
			$dt = \DateTimeImmutable::createFromFormat('!Y-m-d', $day, new \DateTimeZone('UTC'));
			if ($dt === false || $dt->format('Y-m-d') !== $day) {
				continue;
			}
			$map[$day] = max(0, ($map[$day] ?? 0) + max(0, $reviews));
		}
		return $map;
	}

	private static function currentStreak(array $map, \DateTimeImmutable $end): int {
		$cursor = $end;
		if (($map[$cursor->format('Y-m-d')] ?? 0) <= 0) {
			$cursor = $cursor->modify('-1 day');
		}
		$streak = 0;
		while (($map[$cursor->format('Y-m-d')] ?? 0) > 0) {
			$streak++;
			$cursor = $cursor->modify('-1 day');
			if ($streak > 3650) {
				break;
			}
		}
		return $streak;
	}

	private static function date(string $day): \DateTimeImmutable {
		if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $day)) {
			throw new \InvalidArgumentException('invalid_day');
		}
		$d = \DateTimeImmutable::createFromFormat('!Y-m-d', $day, new \DateTimeZone('UTC'));
		if ($d === false || $d->format('Y-m-d') !== $day) {
			throw new \InvalidArgumentException('invalid_day');
		}
		return $d;
	}
}
