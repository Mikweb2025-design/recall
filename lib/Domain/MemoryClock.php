<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Memory Clock: at which hour, and how far into a sitting, does one learner remember best?
 *
 * Comparing raw hit rates would be unfair (hard cards in the morning, easy ones at night), so every
 * answer is compared with what FSRS expected for exactly that card after exactly that pause. A group
 * of answers is then compared with all the learner's other answers, never with other people.
 * Pure PHP, no Nextcloud dependencies.
 */
final class MemoryClock {
	/** A memory test needs a pause of at least half a day; shorter repeats say nothing about memory. */
	public const MIN_PAUSE = 43200;
	/** Verdicts need this many memory tests, and this many on each side of a comparison. */
	public const MIN_TESTS = 60;
	public const MIN_GROUP = 30;
	/** A break longer than this ends a sitting. */
	public const SITTING_GAP = 1200;
	/** z values: the hour is picked out of 24 windows, so "clear" is deliberately strict. */
	public const Z_CLEAR = 2.6;
	public const Z_TENDENCY = 1.8;
	/** First and last card number of each stretch of a sitting; 0 = open end. */
	public const STRETCHES = [[1, 10], [11, 20], [21, 30], [31, 45], [46, 60], [61, 0]];
	public const WINDOW = 3;
	private const RECENT = 6;

	/**
	 * @param list<array{card:int,deck:int,rating:int,pause:int,stability:float,at:int,ms:int}> $rows
	 *        review log of one learner, oldest first; stability is the one *after* that review
	 */
	public static function analyze(array $rows, \DateTimeZone $tz, ?Fsrs $fsrs = null): array {
		$fsrs ??= new Fsrs();
		$synced = self::syncedLater($rows);
		$stability = [];
		$hours = array_fill(0, 24, null);
		for ($h = 0; $h < 24; $h++) {
			$hours[$h] = ['all' => 0, 'sum' => self::zero(), 'ms' => [], 'recent' => []];
		}
		$stretches = array_fill(0, count(self::STRETCHES), self::zero());
		$total = self::zero();
		$days = [];
		$position = 0;
		$lastAt = null;
		$sittings = 0;
		$skipped = 0;

		foreach ($rows as $i => $row) {
			$at = $row['at'];
			if ($lastAt === null || $at - $lastAt > self::SITTING_GAP) {
				$position = 0;
				$sittings++;
			}
			$position++;
			$lastAt = $at;
			$before = $stability[$row['card']] ?? 0.0;
			$stability[$row['card']] = $row['stability'];
			/* Answers that were queued offline carry the time of the upload, not of the answer. */
			if (isset($synced[$i])) {
				$skipped++;
				continue;
			}
			$local = (new \DateTimeImmutable('@' . $at))->setTimezone($tz);
			$h = (int)$local->format('G');
			$hours[$h]['all']++;
			if ($row['pause'] < self::MIN_PAUSE || $before <= 0.0) {
				continue;
			}
			$p = $fsrs->retrievability($row['pause'] / 86400.0, $before);
			$hit = $row['rating'] >= Fsrs::HARD ? 1 : 0;
			$days[$local->format('Y-m-d')] = true;
			self::add($total, $hit, $p);
			self::add($hours[$h]['sum'], $hit, $p);
			self::add($stretches[self::stretchOf($position)], $hit, $p);
			if ($row['ms'] > 0) {
				$hours[$h]['ms'][] = $row['ms'];
			}
			$hours[$h]['recent'][] = [
				'card' => $row['card'],
				'deck' => $row['deck'],
				'at' => $at,
				'date' => $local->format('Y-m-d'),
				'time' => $local->format('H:i'),
				'hit' => $hit === 1,
				'expected' => round($p, 3),
			];
			if (count($hours[$h]['recent']) > self::RECENT) {
				array_shift($hours[$h]['recent']);
			}
		}

		$usual = self::delta($total);
		$out = [];
		foreach ($hours as $h => $bin) {
			$ms = $bin['ms'];
			sort($ms);
			$out[] = self::shape($bin['sum'], $usual) + [
				'hour' => $h,
				'all' => $bin['all'],
				'seconds' => $ms === [] ? null : round($ms[intdiv(count($ms), 2)] / 1000, 1),
				'recent' => array_reverse($bin['recent']),
			];
		}
		$enough = $total['n'] >= self::MIN_TESTS;

		return [
			'status' => $total['n'] === 0 ? 'nodata' : ($enough ? 'ok' : 'thin'),
			'tests' => $total['n'],
			'needed' => self::MIN_TESTS,
			'answers' => count($rows) - $skipped,
			'skippedSynced' => $skipped,
			'days' => count($days),
			'sittings' => $sittings,
			'recalled' => $total['n'] > 0 ? round($total['hits'] / $total['n'], 3) : null,
			'expected' => $total['n'] > 0 ? round($total['exp'] / $total['n'], 3) : null,
			'hours' => $out,
			'best' => $enough ? self::window($hours, $total, 1) : null,
			'worst' => $enough ? self::window($hours, $total, -1) : null,
			'stretches' => array_map(static fn (array $s, int $i): array => self::shape($s, $usual) + [
				'from' => self::STRETCHES[$i][0],
				'to' => self::STRETCHES[$i][1],
			], $stretches, array_keys($stretches)),
			'fade' => $enough ? self::fade($stretches, $total) : null,
		];
	}

	/** Rows that arrived within a second of each other: an offline queue being uploaded. */
	private static function syncedLater(array $rows): array {
		$out = [];
		for ($i = 1, $n = count($rows); $i < $n; $i++) {
			if ($rows[$i]['at'] - $rows[$i - 1]['at'] <= 1) {
				$out[$i] = true;
				$out[$i - 1] = true;
			}
		}
		return $out;
	}

	private static function zero(): array {
		return ['n' => 0, 'hits' => 0, 'exp' => 0.0, 'var' => 0.0];
	}

	private static function add(array &$s, int $hit, float $p): void {
		$s['n']++;
		$s['hits'] += $hit;
		$s['exp'] += $p;
		$s['var'] += $p * (1.0 - $p);
	}

	private static function plus(array $a, array $b, int $sign = 1): array {
		foreach ($a as $k => $v) {
			$a[$k] = $v + $sign * $b[$k];
		}
		return $a;
	}

	/** Recalled minus expected, as a share. */
	private static function delta(array $s): float {
		return $s['n'] > 0 ? ($s['hits'] - $s['exp']) / $s['n'] : 0.0;
	}

	/** One group for the client; lift is in percentage points against the learner's own usual. */
	private static function shape(array $s, float $usual): array {
		return [
			'n' => $s['n'],
			'hits' => $s['hits'],
			'recalled' => $s['n'] > 0 ? round($s['hits'] / $s['n'], 3) : null,
			'expected' => $s['n'] > 0 ? round($s['exp'] / $s['n'], 3) : null,
			'lift' => $s['n'] > 0 ? round((self::delta($s) - $usual) * 100, 1) : null,
		];
	}

	/** A group against all other answers: difference in points and how sure that difference is. */
	private static function compare(array $group, array $total): ?array {
		$rest = self::plus($total, $group, -1);
		if ($group['n'] < self::MIN_GROUP || $rest['n'] < self::MIN_GROUP) {
			return null;
		}
		$diff = self::delta($group) - self::delta($rest);
		$se = sqrt(max(0.0, $group['var']) / ($group['n'] ** 2) + max(0.0, $rest['var']) / ($rest['n'] ** 2));
		return [
			'diff' => $diff,
			'z' => $se > 0 ? $diff / $se : 0.0,
			'n' => $group['n'],
			'recalled' => round($group['hits'] / $group['n'], 3),
			'expected' => round($group['exp'] / $group['n'], 3),
			'restN' => $rest['n'],
			'restRecalled' => round($rest['hits'] / $rest['n'], 3),
			'restExpected' => round($rest['exp'] / $rest['n'], 3),
		];
	}

	private static function level(float $z): string {
		$z = abs($z);
		return $z >= self::Z_CLEAR ? 'clear' : ($z >= self::Z_TENDENCY ? 'tendency' : 'none');
	}

	/** The best ($sign 1) or worst ($sign -1) three hours in a row, around the clock. */
	private static function window(array $hours, array $total, int $sign): ?array {
		$found = null;
		for ($start = 0; $start < 24; $start++) {
			$group = self::zero();
			for ($i = 0; $i < self::WINDOW; $i++) {
				$group = self::plus($group, $hours[($start + $i) % 24]['sum']);
			}
			$c = self::compare($group, $total);
			if ($c === null || $c['diff'] * $sign <= 0) {
				continue;
			}
			/* ties: the window with more answers, then the earlier one */
			if ($found === null || $c['z'] * $sign > $found['z'] * $sign + 1e-9
				|| (abs($c['z'] - $found['z']) <= 1e-9 && $c['n'] > $found['n'])) {
				$found = $c + ['from' => $start];
			}
		}
		if ($found === null) {
			return null;
		}
		/* trim silent hours at the edges, so the label only covers hours that were studied */
		$from = $found['from'];
		$length = self::WINDOW;
		while ($length > 1 && $hours[$from]['sum']['n'] === 0) {
			$from = ($from + 1) % 24;
			$length--;
		}
		while ($length > 1 && $hours[($from + $length - 1) % 24]['sum']['n'] === 0) {
			$length--;
		}
		$found['from'] = $from;
		$found['to'] = ($from + $length) % 24;
		$found['level'] = self::level($found['z']);
		$found['lift'] = round($found['diff'] * 100, 1);
		$found['z'] = round($found['z'], 2);
		unset($found['diff']);
		return $found;
	}

	/** Does recall sag after a certain number of cards in one sitting? */
	private static function fade(array $stretches, array $total): array {
		$found = null;
		$later = self::zero();
		$compared = false;
		for ($i = count($stretches) - 1; $i > 0; $i--) {
			$later = self::plus($later, $stretches[$i]);
			$c = self::compare($later, $total);
			if ($c === null) {
				continue;
			}
			$compared = true;
			if ($c['diff'] <= -0.05 && $c['z'] <= -self::Z_TENDENCY && ($found === null || $c['z'] < $found['z'])) {
				$found = $c + ['after' => self::STRETCHES[$i][0] - 1];
			}
		}
		$reached = 0;
		foreach ($stretches as $i => $s) {
			if ($s['n'] > 0) {
				$reached = self::STRETCHES[$i][1] ?: self::STRETCHES[$i][0];
			}
		}
		if ($found === null) {
			return ['level' => $compared ? 'none' : 'short', 'after' => null, 'reached' => $reached];
		}
		$found['level'] = self::level($found['z']);
		$found['lift'] = round($found['diff'] * 100, 1);
		$found['z'] = round($found['z'], 2);
		unset($found['diff']);
		return $found + ['reached' => $reached];
	}

	private static function stretchOf(int $position): int {
		foreach (self::STRETCHES as $i => [, $to]) {
			if ($to === 0 || $position <= $to) {
				return $i;
			}
		}
		return count(self::STRETCHES) - 1;
	}
}
