<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\Fsrs;
use OCA\Recall\Domain\MemoryClock;
use OCA\Recall\Tests\TestCase;

class MemoryClockTest extends TestCase {
	private array $rows = [];
	private int $card = 0;

	private function row(int $card, int $at, int $rating = 3, int $pause = 0, float $stability = 10.0, int $ms = 4000): array {
		return ['card' => $card, 'deck' => 1, 'rating' => $rating, 'pause' => $pause, 'stability' => $stability, 'at' => $at, 'ms' => $ms];
	}

	/** A card learned long before, then tested once at $at after 10 days (expected 90 %). */
	private function test(int $at, bool $hit): void {
		$this->card++;
		$this->rows[] = $this->row($this->card, $at - 864000 - 60, 3, 0);
		$this->rows[] = $this->row($this->card, $at, $hit ? 3 : 1, 864000);
	}

	/** $n tests at this local hour, one per day, $hits of them recalled. */
	private function block(string $hour, int $n, int $hits, string $zone = 'UTC'): void {
		$tz = new \DateTimeZone($zone);
		for ($i = 0; $i < $n; $i++) {
			$this->test((new \DateTimeImmutable("2026-06-01 $hour:15", $tz))->modify("+$i days")->getTimestamp(), $i < $hits);
		}
	}

	private function run_(string $zone = 'UTC'): array {
		usort($this->rows, static fn (array $a, array $b): int => $a['at'] <=> $b['at']);
		return MemoryClock::analyze($this->rows, new \DateTimeZone($zone));
	}

	private function reset(): void {
		$this->rows = [];
		$this->card = 0;
	}

	public function tests(): array {
		return [
			'an empty log says nothing' => function (): void {
				$this->reset();
				$r = $this->run_();
				$this->assertSame('nodata', $r['status']);
				$this->assertSame(0, $r['tests']);
				$this->assertSame(24, count($r['hours']));
				$this->assertTrue($r['best'] === null && $r['recalled'] === null && $r['fade'] === null);
			},
			'one test is counted but no verdict is given' => function (): void {
				$this->reset();
				$this->block('17', 1, 1);
				$r = $this->run_();
				$this->assertSame('thin', $r['status']);
				$this->assertSame(1, $r['tests']);
				$this->assertSame(1, $r['hours'][17]['n']);
				$this->assertTrue($r['best'] === null);
				$this->assertSame(0.9, $r['expected']);
			},
			'first sight and short repeats are no memory tests' => function (): void {
				$this->reset();
				$t = 1800000000;
				$this->rows = [$this->row(1, $t), $this->row(1, $t + 600, 3, 600), $this->row(1, $t + 90000, 3, 89400)];
				$r = $this->run_();
				$this->assertSame(1, $r['tests']);
				$this->assertSame(3, $r['answers']);
			},
			'expectation comes from the stability before the answer' => function (): void {
				$this->reset();
				$t = 1800000000;
				$this->rows = [$this->row(1, $t, 3, 0, 2.0), $this->row(1, $t + 864000, 3, 864000, 500.0)];
				$r = $this->run_();
				$this->assertSame(round((new Fsrs())->retrievability(10, 2.0), 3), $r['expected']);
			},
			'a strong window and a weak one are found and compared fairly' => function (): void {
				$this->reset();
				$this->block('08', 60, 42);
				$this->block('17', 60, 60);
				$this->block('13', 60, 54);
				$r = $this->run_();
				$this->assertSame('ok', $r['status']);
				$this->assertSame('clear', $r['best']['level']);
				$this->assertSame(17, $r['best']['from']);
				$this->assertSame(18, $r['best']['to']);
				$this->assertSame(60, $r['best']['n']);
				$this->assertSame(120, $r['best']['restN']);
				$this->assertSame(8, $r['worst']['from']);
				$this->assertSame('clear', $r['worst']['level']);
				$this->assertTrue($r['hours'][17]['lift'] > 0 && $r['hours'][8]['lift'] < 0);
			},
			'identical hours are a tie and no pattern is claimed' => function (): void {
				$this->reset();
				$this->block('08', 60, 54);
				$this->block('20', 60, 54);
				$r = $this->run_();
				$this->assertTrue($r['best'] === null || $r['best']['level'] === 'none');
				$this->assertTrue($r['worst'] === null || $r['worst']['level'] === 'none');
			},
			'one single studied hour has nothing to be compared with' => function (): void {
				$this->reset();
				$this->block('08', 100, 90);
				$r = $this->run_();
				$this->assertSame('ok', $r['status']);
				$this->assertTrue($r['best'] === null);
			},
			'a window can run over midnight' => function (): void {
				$this->reset();
				$this->block('23', 30, 30);
				$this->block('00', 30, 30);
				$this->block('12', 80, 56);
				$r = $this->run_();
				$this->assertSame(23, $r['best']['from']);
				$this->assertSame(1, $r['best']['to']);
			},
			'local hours follow the zone across summer and winter time and new year' => function (): void {
				$this->reset();
				foreach (['2026-03-28 18:00', '2026-03-30 18:00', '2026-10-24 18:00', '2026-10-26 18:00', '2026-12-31 23:30', '2027-01-01 00:30'] as $local) {
					$this->test((new \DateTimeImmutable($local, new \DateTimeZone('Europe/Berlin')))->getTimestamp(), true);
				}
				$r = $this->run_('Europe/Berlin');
				$this->assertSame(4, $r['hours'][18]['n']);
				$this->assertSame(1, $r['hours'][23]['n']);
				$this->assertSame(1, $r['hours'][0]['n']);
				$this->assertSame('2027-01-01', $r['hours'][0]['recent'][0]['date']);
				$this->assertSame(0, $this->run_()['hours'][18]['n']);
			},
			'answers uploaded in one burst after offline use are left out' => function (): void {
				$this->reset();
				$t = 1800000000;
				$this->rows = [$this->row(1, $t), $this->row(2, $t), $this->row(1, $t + 864000, 3, 864000), $this->row(2, $t + 864000, 3, 864000), $this->row(3, $t + 900000)];
				$r = $this->run_();
				$this->assertSame(4, $r['skippedSynced']);
				$this->assertSame(0, $r['tests']);
				$this->assertSame(1, $r['answers']);
			},
			'recall that sags late in a sitting is noticed' => function (): void {
				$this->reset();
				/* six sittings of 30 cards, 10 s apart: the last ten are mostly forgotten */
				for ($s = 0; $s < 6; $s++) {
					for ($i = 0; $i < 30; $i++) {
						$card = $s * 100 + $i + 1;
						$at = 1800000000 + $s * 86400 + $i * 10;
						$this->rows[] = $this->row($card, $at - 864000 * 20);
						$this->rows[] = $this->row($card, $at, $i < 20 || $i % 3 === 0 ? 3 : 1, 864000);
					}
				}
				$r = $this->run_();
				$this->assertSame(20, $r['fade']['after']);
				$this->assertSame('clear', $r['fade']['level']);
				$this->assertSame(60, $r['stretches'][0]['n']);
				$this->assertSame(60, $r['stretches'][2]['n']);
				$this->assertSame(30, $r['fade']['reached']);
			},
			'short sittings give no statement about length' => function (): void {
				$this->reset();
				$this->block('09', 70, 63);
				$r = $this->run_();
				$this->assertSame('short', $r['fade']['level']);
				$this->assertSame(10, $r['fade']['reached']);
			},
		];
	}
}
