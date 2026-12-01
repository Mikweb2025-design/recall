<?php

declare(strict_types=1);

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\LiveLogic;
use OCA\Recall\Tests\TestCase;

class LiveLogicTest extends TestCase {
	public function tests(): array {
		return [
			'points: fast answers earn more, streak adds a bonus' => function (): void {
				$this->assertSame(1000, LiveLogic::points(0, 20000, 1));
				$this->assertSame(500, LiveLogic::points(20000, 20000, 1));
				$this->assertSame(500, LiveLogic::points(99999, 20000, 1));
				$this->assertSame(750, LiveLogic::points(10000, 20000, 1));
				$this->assertSame(850, LiveLogic::points(10000, 20000, 2));
				$this->assertSame(1250, LiveLogic::points(10000, 20000, 99));
			},
			'answer window respects the server clock' => function (): void {
				$this->assertFalse(LiveLogic::answerWindowOpen(999, 1000, 20000));
				$this->assertTrue(LiveLogic::answerWindowOpen(1000, 1000, 20000));
				$this->assertTrue(LiveLogic::answerWindowOpen(22000, 1000, 20000));
				$this->assertFalse(LiveLogic::answerWindowOpen(22001, 1000, 20000));
			},
			'questions: four distinct options with the right answer included' => function (): void {
				$cards = [];
				for ($i = 1; $i <= 8; $i++) {
					$cards[] = ['id' => $i, 'front' => "Frage **$i**?", 'back' => "Antwort $i"];
				}
				$cards[] = ['id' => 9, 'front' => 'Doppelt', 'back' => 'Antwort 1'];
				$qs = LiveLogic::buildQuestions($cards, 5);
				$this->assertCount(5, $qs);
				foreach ($qs as $q) {
					$this->assertCount(4, $q['options']);
					$this->assertSame(4, count(array_unique($q['options'])));
					$this->assertSame('Antwort ' . $q['id'], $q['options'][$q['correct']]);
					$this->assertTrue(strpos($q['q'], '*') === false);
				}
			},
			'questions: too few usable cards give no quiz' => function (): void {
				$this->assertCount(0, LiveLogic::buildQuestions([['id' => 1, 'front' => 'a', 'back' => 'b'], ['id' => 2, 'front' => 'c', 'back' => 'd']], 5));
			},
			'codes and nicknames are well formed' => function (): void {
				$this->assertSame(1, preg_match('/^\d{6}$/', LiveLogic::code()));
				$this->assertSame('Anna', LiveLogic::nick("  <b>Anna</b> ", 'x'));
				$this->assertSame('Fallback', LiveLogic::nick('   ', 'Fallback'));
				$this->assertSame(20, mb_strlen(LiveLogic::nick(str_repeat('ä', 50), 'x'), 'UTF-8'));
			},
		];
	}
}
