<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * FSRS-6 scheduler (pure PHP, no Nextcloud dependencies).
 *
 * References: "Optimizing Spaced Repetition Scheduling with the FSRS algorithm"
 * (Free Spaced Repetition Scheduler, open source). The formulas are the ones used by
 * ts-fsrs 5.x / Anki 24.x with day granularity. The default parameters (weights) are the published
 * FSRS defaults of the open-spaced-repetition project (MIT licence, (c) the FSRS contributors);
 * the code itself is an independent PHP implementation. All state is a plain array:
 *   ['stability' => float, 'difficulty' => float, 'reps' => int, 'lapses' => int,
 *    'phase' => int, 'lastReview' => int|null]
 * Phase: 0 new, 1 learning, 2 review, 3 relearning.
 */
class Fsrs {
	public const PHASE_NEW = 0;
	public const PHASE_LEARNING = 1;
	public const PHASE_REVIEW = 2;
	public const PHASE_RELEARNING = 3;

	public const AGAIN = 1;
	public const HARD = 2;
	public const GOOD = 3;
	public const EASY = 4;

	private const DECAY = -0.5;
	private const FACTOR = 19.0 / 81.0;
	private const MIN_STABILITY = 0.01;
	private const MAX_INTERVAL_DAYS = 36500;

	/** FSRS-6 default weights (21 parameters). */
	public const DEFAULT_WEIGHTS = [
		0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194,
		0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629,
		1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542,
	];

	/** @var float[] */
	private array $w;

	/** @param float[]|null $weights */
	public function __construct(?array $weights = null) {
		$w = $weights ?? self::DEFAULT_WEIGHTS;
		if (count($w) < 19) {
			throw new \InvalidArgumentException('FSRS needs at least 19 weights');
		}
		$this->w = array_values(array_map('floatval', $w));
	}

	/** Probability of remembering after $days, given stability. */
	public function retrievability(float $days, float $stability): float {
		if ($stability <= 0) {
			return 0.0;
		}
		$days = max(0.0, $days);
		return (1.0 + self::FACTOR * $days / $stability) ** self::DECAY;
	}

	/**
	 * The constants of the forgetting curve, for a client that draws it: (1 + factor * days / stability) ^ decay.
	 * @return array{factor:float,decay:float}
	 */
	public static function curve(): array {
		return ['factor' => self::FACTOR, 'decay' => self::DECAY];
	}

	/** Interval in days for a target retention (0.9 by default). */
	public function interval(float $stability, float $retention = 0.9): float {
		$retention = min(0.99, max(0.7, $retention));
		$stability = max(self::MIN_STABILITY, $stability);
		return ($stability / self::FACTOR) * ($retention ** (1.0 / self::DECAY) - 1.0);
	}

	/** Initial stability for the first rating. */
	public function initialStability(int $grade): float {
		$grade = $this->grade($grade);
		return max(self::MIN_STABILITY, $this->w[$grade - 1]);
	}

	/** Initial difficulty for the first rating. */
	public function initialDifficulty(int $grade): float {
		$grade = $this->grade($grade);
		$d = $this->w[4] - exp($this->w[5] * ($grade - 1)) + 1.0;
		return $this->clampDifficulty($d);
	}

	/**
	 * Applies one review and returns the new state plus the interval in seconds.
	 *
	 * @param array{stability:float,difficulty:float,reps:int,lapses:int,phase:int,lastReview:?int} $state
	 * @return array{stability:float,difficulty:float,reps:int,lapses:int,phase:int,lastReview:int,interval:int,retention:float}
	 */
	public function review(array $state, int $grade, int $now): array {
		$grade = $this->grade($grade);
		$phase = (int)($state['phase'] ?? self::PHASE_NEW);
		$stability = (float)($state['stability'] ?? 0.0);
		$difficulty = (float)($state['difficulty'] ?? 0.0);
		$reps = (int)($state['reps'] ?? 0);
		$lapses = (int)($state['lapses'] ?? 0);
		$last = $state['lastReview'] ?? null;
		$elapsedDays = $last === null ? 0.0 : max(0.0, ($now - (int)$last) / 86400.0);
		$retention = $last === null ? 0.0 : $this->retrievability($elapsedDays, $stability);

		if ($phase === self::PHASE_NEW || $reps === 0) {
			$newStability = $this->initialStability($grade);
			$newDifficulty = $this->initialDifficulty($grade);
			$newPhase = $grade === self::AGAIN ? self::PHASE_LEARNING : ($newStability >= 1.0 ? self::PHASE_REVIEW : self::PHASE_LEARNING);
		} else {
			$newDifficulty = $this->nextDifficulty($difficulty, $grade);
			if ($elapsedDays < 1.0) {
				$newStability = $this->shortTermStability($stability, $grade);
			} elseif ($grade === self::AGAIN) {
				$newStability = $this->forgetStability($difficulty, $stability, $retention);
				$lapses++;
			} else {
				$newStability = $this->recallStability($difficulty, $stability, $retention, $grade);
			}
			if ($grade === self::AGAIN) {
				$newPhase = self::PHASE_RELEARNING;
			} elseif ($phase === self::PHASE_RELEARNING || $phase === self::PHASE_LEARNING) {
				$newPhase = $newStability >= 1.0 ? self::PHASE_REVIEW : self::PHASE_LEARNING;
			} else {
				$newPhase = self::PHASE_REVIEW;
			}
		}

		$newStability = max(self::MIN_STABILITY, min($newStability, (float)self::MAX_INTERVAL_DAYS));
		$seconds = $this->nextIntervalSeconds($newStability, $grade, $newPhase === self::PHASE_LEARNING || $newPhase === self::PHASE_RELEARNING);

		return [
			'stability' => $newStability,
			'difficulty' => $newDifficulty,
			'reps' => $reps + 1,
			'lapses' => $lapses,
			'phase' => $newPhase,
			'lastReview' => $now,
			'interval' => $seconds,
			'retention' => round($retention, 4),
		];
	}

	/** Preview of the four intervals in seconds, without changing anything. */
	public function preview(array $state, int $now): array {
		$out = [];
		foreach ([self::AGAIN, self::HARD, self::GOOD, self::EASY] as $g) {
			$out[$g] = $this->review($state, $g, $now)['interval'];
		}
		return ['again' => $out[self::AGAIN], 'hard' => $out[self::HARD], 'good' => $out[self::GOOD], 'easy' => $out[self::EASY]];
	}

	public function nextDifficulty(float $difficulty, int $grade): float {
		$grade = $this->grade($grade);
		$delta = -$this->w[6] * ($grade - 3);
		$damped = $difficulty + $delta * (10.0 - $difficulty) / 9.0;
		$d = $this->w[7] * $this->initialDifficulty(self::EASY) + (1.0 - $this->w[7]) * $damped;
		return $this->clampDifficulty($d);
	}

	public function recallStability(float $difficulty, float $stability, float $retention, int $grade): float {
		$grade = $this->grade($grade);
		$hardPenalty = $grade === self::HARD ? $this->w[15] : 1.0;
		$easyBonus = $grade === self::EASY ? $this->w[16] : 1.0;
		$s = $stability * (1.0 + exp($this->w[8]) * (11.0 - $difficulty) * ($stability ** -$this->w[9])
			* (exp($this->w[10] * (1.0 - $retention)) - 1.0) * $hardPenalty * $easyBonus);
		return max(self::MIN_STABILITY, $s);
	}

	public function forgetStability(float $difficulty, float $stability, float $retention): float {
		$s = $this->w[11] * ($difficulty ** -$this->w[12]) * ((($stability + 1.0) ** $this->w[13]) - 1.0)
			* exp($this->w[14] * (1.0 - $retention));
		return max(self::MIN_STABILITY, min($s, $stability));
	}

	/** Same-day review (learning step). */
	public function shortTermStability(float $stability, int $grade): float {
		$grade = $this->grade($grade);
		$w17 = $this->w[17] ?? 0.0;
		$w18 = $this->w[18] ?? 0.0;
		return max(self::MIN_STABILITY, $stability * exp($w17 * ($grade - 3 + $w18)));
	}

	private function nextIntervalSeconds(float $stability, int $grade, bool $learning): int {
		if ($learning && $grade === self::AGAIN) {
			return 600; // 10 minutes
		}
		if ($learning) {
			return 600 * $grade; // hard 20 min, good 30 min, easy 40 min
		}
		$days = $this->interval($stability);
		if ($grade === self::AGAIN) {
			$days = min($days, 1.0);
		}
		$days = max(1.0, min($days, (float)self::MAX_INTERVAL_DAYS));
		if ($grade === self::HARD) {
			$days *= 0.8;
		}
		return (int)round($days * 86400);
	}

	private function clampDifficulty(float $d): float {
		return max(1.0, min(10.0, $d));
	}

	private function grade(int $grade): int {
		return max(self::AGAIN, min(self::EASY, $grade));
	}
}
