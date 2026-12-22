<?php

declare(strict_types=1);

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\ExamRunway;
use OCA\Recall\Domain\Fsrs;
use OCA\Recall\Domain\MemoryGarden;
use OCA\Recall\Domain\Scheduler;
use OCA\Recall\Tests\TestCase;

class MemoryGardenTest extends TestCase {
	private const DAY = 86400;

	private function state(float $stability, int $last, int $due, array $over = []): array {
		return $over + ['stability' => $stability, 'difficulty' => 5.0, 'reps' => 3, 'lapses' => 0, 'phase' => Fsrs::PHASE_REVIEW, 'lastReview' => $last, 'dueAt' => $due, 'suspended' => false];
	}

	private function cards(int $n): array {
		$out = [];
		for ($i = 1; $i <= $n; $i++) {
			$out[] = ['id' => $i, 'front' => 'q' . $i];
		}
		return $out;
	}

	public function tests(): array {
		$now = (int)gmmktime(10, 0, 0, 12, 22, 2026); /* the horizon crosses a year end */

		return [
			'an empty deck is an empty garden' => function () use ($now): void {
				$g = MemoryGarden::grow([], [], $now, 20);
				$this->assertSame([], $g['plants']);
				$this->assertCount(91, $g['outlook']['stop']);
				$this->assertEqualsWithDelta(0.0, $g['outlook']['tend'][90], 0.0001);
			},
			'one card wilts exactly along the forgetting curve' => function () use ($now): void {
				$g = MemoryGarden::grow($this->cards(1), [1 => $this->state(10.0, $now, $now + 10 * self::DAY)], $now, 20);
				$this->assertEqualsWithDelta(1.0, $g['outlook']['stop'][0], 0.005);
				$this->assertEqualsWithDelta(0.9, $g['outlook']['stop'][10], 0.005);
				for ($d = 1; $d <= 90; $d++) {
					$this->assertTrue($g['outlook']['stop'][$d] <= $g['outlook']['stop'][$d - 1], 'never recovers alone');
				}
			},
			'today is the same number in both modes, whatever is overdue' => function () use ($now): void {
				$g = MemoryGarden::grow($this->cards(3), [
					1 => $this->state(2.0, $now - 30 * self::DAY, $now - 28 * self::DAY),
					2 => $this->state(5.0, $now - 5 * self::DAY, $now),
				], $now, 20);
				$this->assertSame($g['outlook']['stop'][0], $g['outlook']['tend'][0]);
				$this->assertSame(0, $g['outlook']['reviews'][0]);
				$this->assertGreaterThan($g['outlook']['stop'][1], $g['outlook']['tend'][1]);
			},
			'daily reviews agree with Exam Runway for the same deck and day' => function () use ($now): void {
				$states = [];
				for ($i = 1; $i <= 12; $i++) {
					$last = $now - $i * 40000;
					$states[$i] = $this->state(1.5 * $i, $last, $last + (int)(1.5 * $i * self::DAY), ['difficulty' => 3.0 + $i / 3, 'lapses' => $i % 3]);
				}
				$g = MemoryGarden::grow($this->cards(12), $states, $now, 0);
				foreach ([7, 30, 90] as $d) {
					$exam = ExamRunway::plan(array_values($states), 12, $now, $now + $d * self::DAY, 0.8);
					$this->assertEqualsWithDelta($exam['retention'] * 12, $g['outlook']['tend'][$d], 0.02, "with reviews, day $d");
					$this->assertEqualsWithDelta($exam['doNothingRetention'] * 12, $g['outlook']['stop'][$d], 0.02, "without, day $d");
					$this->assertSame($exam['totalReviews'], array_sum(array_slice($g['outlook']['reviews'], 0, $d + 1)), "reviews until day $d");
				}
			},
			'new cards are seeds and start at the daily pace' => function () use ($now): void {
				$g = MemoryGarden::grow($this->cards(5), [], $now, 2);
				$this->assertSame(5, $g['seeds']);
				$this->assertTrue($g['plants'][0]['seed']);
				$this->assertSame(null, $g['plants'][0]['dueAt']);
				$this->assertSame([1, 1, 2, 2, 3], array_map(static fn (array $p): int => $p['plan'][0][0], $g['plants']));
				$this->assertEqualsWithDelta(0.0, $g['outlook']['stop'][90], 0.0001, 'a seed is never counted as remembered');
				$this->assertSame([], MemoryGarden::grow($this->cards(2), [], $now, 0)['plants'][0]['plan'], 'pace 0 plants nothing');
			},
			'paused cards are left out, resumed empty states are seeds' => function () use ($now): void {
				$g = MemoryGarden::grow($this->cards(3), [
					1 => $this->state(9.0, $now, $now + 9 * self::DAY, ['suspended' => true]),
					2 => $this->state(0.0, $now, 0, ['reps' => 0, 'lastReview' => null, 'phase' => 0]),
					3 => $this->state(9.0, $now, $now + 9 * self::DAY, ['lapses' => 4]),
				], $now, 20);
				$this->assertSame(1, $g['paused']);
				$this->assertSame([2, 3], array_column($g['plants'], 'id'));
				$this->assertTrue($g['plants'][0]['seed']);
				$this->assertSame(4, $g['plants'][1]['lapses']);
			},
			'learning steps of one day are folded into one entry' => function () use ($now): void {
				$plan = MemoryGarden::plan($this->state(0.3, $now, $now + 600, ['phase' => Fsrs::PHASE_RELEARNING]), $now, $now);
				$this->assertSame(1, $plan[0][0]);
				$this->assertGreaterThan(1, $plan[0][3]);
				$this->assertSame(count($plan), count(array_unique(array_column($plan, 0))));
				foreach ($plan as $p) {
					$this->assertTrue($p[1] < MemoryGarden::HORIZON && $p[0] <= MemoryGarden::HORIZON);
				}
			},
			'3000 plants are computed quickly' => function () use ($now): void {
				$states = [];
				for ($i = 1; $i <= 2500; $i++) {
					$states[$i] = $this->state(0.5 + $i % 60, $now - self::DAY, $now + ($i % 40) * 3600);
				}
				$t = microtime(true);
				MemoryGarden::grow($this->cards(3000), $states, $now, 20);
				$this->assertLessThan(2.0, microtime(true) - $t);
			},
			'watering: due cards only, most forgotten first, ties by due date and id' => function () use ($now): void {
				$row = static fn (int $id, float $s, ?int $ago, int $due): array => ['id' => $id, 'stability' => $s, 'lastReview' => $ago === null ? null : $now - $ago * 86400, 'dueAt' => $now + $due];
				$s = new Scheduler();
				$this->assertSame([], $s->wilted([], $now));
				$this->assertSame([3, 1, 4, 2], $s->wilted([
					$row(1, 10.0, 20, -5), $row(2, 10.0, 11, -900), $row(3, 1.0, 20, -5),
					$row(4, 10.0, 20, -5), $row(5, 1.0, 90, 60), $row(6, 0.0, null, -5),
				], $now));
			},
		];
	}
}
