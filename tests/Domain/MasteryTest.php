<?php

declare(strict_types=1);

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\Fsrs;
use OCA\Recall\Domain\Mastery;
use OCA\Recall\Tests\TestCase;

class MasteryTest extends TestCase {
	public function tests(): array {
		return [
			'card mastery by phase' => function (): void {
				$this->assertSame(0.0, Mastery::card(30.0, Fsrs::PHASE_NEW));
				$this->assertSame(0.25, Mastery::card(30.0, Fsrs::PHASE_LEARNING));
				$this->assertSame(0.25, Mastery::card(30.0, Fsrs::PHASE_RELEARNING));
				$this->assertEqualsWithDelta(0.75, Mastery::card(21.0, Fsrs::PHASE_REVIEW), 0.0001);
				$this->assertEqualsWithDelta(0.45, Mastery::card(10.0, Fsrs::PHASE_REVIEW), 0.0001);
				$this->assertSame(0.0, Mastery::card(0.5, Fsrs::PHASE_REVIEW));
			},
			'deck mastery is the share of mastered cards' => function (): void {
				$states = [
					['stability' => 21.0, 'phase' => Fsrs::PHASE_REVIEW],
					['stability' => 1.0, 'phase' => Fsrs::PHASE_REVIEW],
					['stability' => 5.0, 'phase' => Fsrs::PHASE_LEARNING],
				];
				$this->assertEqualsWithDelta(0.25, Mastery::deck($states, 4), 0.0001);
				$this->assertSame(0.0, Mastery::deck($states, 0));
			},
			'streak counts today first then yesterday' => function (): void {
				$this->assertSame(3, Mastery::streak(['2026-11-29', '2026-11-30', '2026-12-01'], '2026-12-01'));
				$this->assertSame(2, Mastery::streak(['2026-11-29', '2026-11-30'], '2026-12-01'));
				$this->assertSame(0, Mastery::streak(['2026-11-28', '2026-11-29'], '2026-12-01'));
				$this->assertSame(0, Mastery::streak([], '2026-12-01'));
			},
			'longest streak ignores gaps and order' => function (): void {
				$days = ['2026-01-05', '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-07'];
				$this->assertSame(3, Mastery::longestStreak($days));
				$this->assertSame(1, Mastery::longestStreak(['2026-02-01']));
				$this->assertSame(0, Mastery::longestStreak([]));
			},
			'forecast has 30 buckets and counts due dates' => function (): void {
				$now = strtotime('2026-12-01 12:00:00 UTC');
				$due = [$now, $now + 2 * 86400, $now + 2 * 86400 + 3600, $now - 86400, $now + 60 * 86400];
				$forecast = Mastery::forecast($due, $now, 30);
				$this->assertCount(30, $forecast);
				$this->assertSame(1, $forecast['2026-12-01']);
				$this->assertSame(2, $forecast['2026-12-03']);
				$this->assertSame(0, $forecast['2026-12-02']);
			},
			'retention rounds and protects division by zero' => function (): void {
				$this->assertSame(0.0, Mastery::retention(0, 0));
				$this->assertEqualsWithDelta(0.75, Mastery::retention(4, 3), 0.0001);
				$this->assertSame(1.0, Mastery::retention(10, 10));
			},
		];
	}
}
