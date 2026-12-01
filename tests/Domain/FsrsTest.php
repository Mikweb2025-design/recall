<?php

declare(strict_types=1);

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\Fsrs;
use OCA\Recall\Tests\TestCase;

class FsrsTest extends TestCase {
	public function tests(): array {
		$fsrs = new Fsrs();

		return [
			'retrievability starts at one and decays' => function () use ($fsrs): void {
				$this->assertEqualsWithDelta(1.0, $fsrs->retrievability(0.0, 10.0), 0.0001);
				$this->assertEqualsWithDelta(0.9, $fsrs->retrievability(10.0, 10.0), 0.01);
				$this->assertLessThan($fsrs->retrievability(10.0, 10.0), $fsrs->retrievability(30.0, 10.0));
				$this->assertSame(0.0, $fsrs->retrievability(5.0, 0.0));
			},
			'interval at 90 percent equals stability' => function () use ($fsrs): void {
				$this->assertEqualsWithDelta(10.0, $fsrs->interval(10.0), 0.02);
				$this->assertEqualsWithDelta(1.0, $fsrs->interval(1.0), 0.02);
				$this->assertGreaterThan($fsrs->interval(10.0), $fsrs->interval(10.0, 0.8));
			},
			'initial stability grows with the rating' => function () use ($fsrs): void {
				$again = $fsrs->initialStability(Fsrs::AGAIN);
				$hard = $fsrs->initialStability(Fsrs::HARD);
				$good = $fsrs->initialStability(Fsrs::GOOD);
				$easy = $fsrs->initialStability(Fsrs::EASY);
				$this->assertGreaterThan($again, $hard);
				$this->assertGreaterThan($hard, $good);
				$this->assertGreaterThan($good, $easy);
				$this->assertEqualsWithDelta(0.212, $again, 0.0001);
				$this->assertEqualsWithDelta(1.2931, $hard, 0.0001);
			},
			'initial difficulty stays inside 1..10' => function () use ($fsrs): void {
				foreach ([1, 2, 3, 4] as $grade) {
					$d = $fsrs->initialDifficulty($grade);
					$this->assertGreaterThan(0.99, $d);
					$this->assertLessThan(10.01, $d);
				}
				$this->assertGreaterThan($fsrs->initialDifficulty(Fsrs::EASY), $fsrs->initialDifficulty(Fsrs::AGAIN));
			},
			'first good review schedules days ahead' => function () use ($fsrs): void {
				$state = ['stability' => 0.0, 'difficulty' => 0.0, 'reps' => 0, 'lapses' => 0, 'phase' => Fsrs::PHASE_NEW, 'lastReview' => null];
				$result = $fsrs->review($state, Fsrs::GOOD, 1_000_000);
				$this->assertSame(Fsrs::PHASE_REVIEW, $result['phase']);
				$this->assertSame(1, $result['reps']);
				$this->assertGreaterThan(86400, (float)$result['interval']);
				$this->assertSame(1_000_000, $result['lastReview']);
			},
			'again on a new card waits ten minutes' => function () use ($fsrs): void {
				$state = ['stability' => 0.0, 'difficulty' => 0.0, 'reps' => 0, 'lapses' => 0, 'phase' => Fsrs::PHASE_NEW, 'lastReview' => null];
				$result = $fsrs->review($state, Fsrs::AGAIN, 1_000_000);
				$this->assertSame(600, $result['interval']);
				$this->assertSame(Fsrs::PHASE_LEARNING, $result['phase']);
			},
			'mature good review increases stability' => function () use ($fsrs): void {
				$now = 2_000_000;
				$state = ['stability' => 5.0, 'difficulty' => 5.0, 'reps' => 3, 'lapses' => 0, 'phase' => Fsrs::PHASE_REVIEW, 'lastReview' => $now - 5 * 86400];
				$good = $fsrs->review($state, Fsrs::GOOD, $now);
				$this->assertGreaterThan(5.0, $good['stability']);
				$this->assertGreaterThan(86400 * 5, (float)$good['interval']);
				$easy = $fsrs->review($state, Fsrs::EASY, $now);
				$this->assertGreaterThan($good['stability'], $easy['stability']);
			},
			'again on a mature card lapses and shrinks stability' => function () use ($fsrs): void {
				$now = 2_000_000;
				$state = ['stability' => 30.0, 'difficulty' => 4.0, 'reps' => 6, 'lapses' => 1, 'phase' => Fsrs::PHASE_REVIEW, 'lastReview' => $now - 30 * 86400];
				$result = $fsrs->review($state, Fsrs::AGAIN, $now);
				$this->assertSame(2, $result['lapses']);
				$this->assertSame(Fsrs::PHASE_RELEARNING, $result['phase']);
				$this->assertLessThan(30.0, $result['stability']);
				$this->assertLessThan(86400 * 2, (float)$result['interval']);
			},
			'same day review uses short term curve' => function () use ($fsrs): void {
				$now = 1_000_000;
				$state = ['stability' => 2.0, 'difficulty' => 5.0, 'reps' => 1, 'lapses' => 0, 'phase' => Fsrs::PHASE_LEARNING, 'lastReview' => $now - 3600];
				$result = $fsrs->review($state, Fsrs::GOOD, $now);
				$this->assertGreaterThan(0.0, $result['stability']);
				$this->assertSame($now, $result['lastReview']);
			},
			'preview returns four increasing intervals' => function () use ($fsrs): void {
				$state = ['stability' => 0.0, 'difficulty' => 0.0, 'reps' => 0, 'lapses' => 0, 'phase' => Fsrs::PHASE_NEW, 'lastReview' => null];
				$p = $fsrs->preview($state, 1_000_000);
				$this->assertSame(['again', 'hard', 'good', 'easy'], array_keys($p));
				$this->assertLessThan((float)$p['hard'], (float)$p['again']);
				$this->assertLessThan((float)$p['good'], (float)$p['hard']);
				$this->assertLessThan((float)$p['easy'], (float)$p['good']);
			},
			'weights are validated' => function (): void {
				$this->assertThrows(fn () => new Fsrs([0.1, 0.2, 0.3]));
			},
		];
	}
}
