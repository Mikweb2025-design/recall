<?php

declare(strict_types=1);

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\ExamRunway;
use OCA\Recall\Domain\Fsrs;
use OCA\Recall\Tests\TestCase;

class ExamRunwayTest extends TestCase {
	private function state(float $stability, int $dueAt, ?int $lastReview, int $phase = Fsrs::PHASE_REVIEW): array {
		return ['stability' => $stability, 'difficulty' => 5.0, 'reps' => 3, 'lapses' => 0, 'phase' => $phase, 'lastReview' => $lastReview, 'dueAt' => $dueAt];
	}

	public function tests(): array {
		$now = (int)gmmktime(10, 0, 0, 12, 20, 2026);

		return [
			'no cards is an honest nodata' => function () use ($now): void {
				$r = ExamRunway::plan([], 0, $now, $now + 10 * 86400);
				$this->assertSame('nodata', $r['status']);
				$this->assertSame(0, $r['totalCards']);
			},
			'a target in the past is invalid' => function () use ($now): void {
				$r = ExamRunway::plan([$this->state(10.0, $now + 86400, $now)], 1, $now, $now - 86400);
				$this->assertSame('invalid', $r['status']);
			},
			'doing nothing decays exactly like the forgetting curve' => function () use ($now): void {
				// stability 10, target in 10 days: R(10 days | s=10) = 0.9
				$r = ExamRunway::plan([$this->state(10.0, $now + 5 * 86400, $now)], 1, $now, $now + 10 * 86400);
				$this->assertEqualsWithDelta(0.9, $r['doNothingRetention'], 0.01);
			},
			'the plan introduces every new card before the target' => function () use ($now): void {
				$states = [];
				for ($i = 0; $i < 20; $i++) {
					$states[] = $this->state(30.0, $now + 3 * 86400, $now - 86400);
				}
				$r = ExamRunway::plan($states, 100, $now, $now + 14 * 86400, 0.9);
				$this->assertSame('ok', $r['status']);
				$this->assertSame(80, $r['newCards']);
				$this->assertEqualsWithDelta(1.0, $r['coverage'], 0.0001);
				$this->assertGreaterThan(80, $r['totalReviews']);
				$this->assertTrue($r['recommendedNewPerDay'] >= 6);
				$this->assertSame(14, $r['daysLeft']);
				$this->assertTrue(count($r['days']) >= 14);
				$this->assertTrue($r['retention'] <= 1.0);
				$this->assertGreaterThan(0.0, $r['retention']);
				$this->assertTrue($r['finishedDay'] !== null);
				$this->assertGreaterThan(0, $r['minutes']);
			},
			'with plenty of time the verdict is ready' => function () use ($now): void {
				$states = [];
				for ($i = 0; $i < 20; $i++) {
					$states[] = $this->state(100.0, $now + 30 * 86400, $now);
				}
				$r = ExamRunway::plan($states, 20, $now, $now + 90 * 86400, 0.85);
				$this->assertSame('ready', $r['verdict']);
				$this->assertEqualsWithDelta(1.0, $r['coverage'], 0.0001);
				$this->assertSame(0, $r['recommendedNewPerDay']);
			},
			'99 percent in two days with 500 new cards is unrealistic, honestly' => function () use ($now): void {
				$r = ExamRunway::plan([], 500, $now, $now + 2 * 86400, 0.99);
				$this->assertSame('unrealistic', $r['verdict']);
				$this->assertLessThan(0.99, $r['retention']);
			},
			'the curve climbs and the peak day is a real day' => function () use ($now): void {
				$states = [$this->state(5.0, $now, $now - 2 * 86400)];
				$r = ExamRunway::plan($states, 11, $now, $now + 10 * 86400, 0.9);
				$first = $r['days'][0]['retention'];
				$last = $r['days'][count($r['days']) - 1]['retention'];
				$this->assertGreaterThan($first, $last);
				$this->assertSame(gmdate('Y-m-d', $now), $r['days'][0]['day']);
				$this->assertTrue($r['peakReviews'] >= 0);
			},
		];
	}
}
