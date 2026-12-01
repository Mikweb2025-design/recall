<?php

declare(strict_types=1);

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\Scheduler;
use OCA\Recall\Tests\TestCase;

class SchedulerTest extends TestCase {
	public function tests(): array {
		$s = new Scheduler();
		$now = 1_700_000_000;
		$due = [
			['id' => 1, 'dueAt' => $now - 100, 'phase' => 2],
			['id' => 2, 'dueAt' => $now - 500, 'phase' => 2],
			['id' => 3, 'dueAt' => $now + 3600, 'phase' => 2],
		];
		$new = [['id' => 10], ['id' => 11], ['id' => 12]];

		return [
			'only due cards, earliest first' => function () use ($s, $due, $new, $now): void {
				$queue = $s->queue($due, [], $now, ['newPerDay' => 20]);
				$this->assertSame([2, 1], $queue);
			},
			'new cards start after due cards at ratio 1' => function () use ($s, $due, $new, $now): void {
				$queue = $s->queue($due, $new, $now, ['newPerDay' => 20, 'dueRatio' => 1.0, 'limit' => 4]);
				$this->assertSame([2, 1, 10, 11], $queue);
			},
			'ratio mixes new cards in' => function () use ($s, $due, $new, $now): void {
				$queue = $s->queue($due, $new, $now, ['newPerDay' => 20, 'dueRatio' => 0.5, 'limit' => 4]);
				$this->assertCount(4, $queue);
				$this->assertSame(2, count(array_intersect($queue, [1, 2])));
			},
			'newPerDay caps the new cards' => function () use ($s, $due, $new, $now): void {
				$queue = $s->queue([], $new, $now, ['newPerDay' => 1, 'dueRatio' => 0, 'limit' => 10]);
				$this->assertSame([10], $queue);
			},
			'suspended cards are skipped' => function () use ($s, $now): void {
				$queue = $s->queue(
					[['id' => 1, 'dueAt' => $now - 10, 'phase' => 2, 'suspended' => true]],
					[['id' => 2, 'suspended' => true], ['id' => 3]],
					$now
				);
				$this->assertSame([3], $queue);
			},
			'limit is respected and clamped' => function () use ($s, $due, $new, $now): void {
				$queue = $s->queue($due, $new, $now, ['newPerDay' => 20, 'limit' => 2]);
				$this->assertCount(2, $queue);
				$big = $s->queue($due, $new, $now, ['limit' => 99999]);
				$this->assertLessThan(201.0, (float)count($big));
			},
			'no new cards means only due cards' => function () use ($s, $due, $now): void {
				$queue = $s->queue($due, [], $now, ['dueRatio' => 0.9]);
				$this->assertSame([2, 1], $queue);
			},
			'counts report due, capped new and done' => function () use ($s, $due, $new): void {
				$counts = $s->counts($due, $new, 7, ['newPerDay' => 2]);
				$this->assertSame(['due' => 3, 'new' => 2, 'done' => 7], $counts);
			},
		];
	}
}
