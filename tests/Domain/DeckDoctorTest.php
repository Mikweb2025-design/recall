<?php

declare(strict_types=1);

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\DeckDoctor;
use OCA\Recall\Tests\TestCase;

class DeckDoctorTest extends TestCase {
	private function card(int $id, string $front, string $back, bool $suspended = false): array {
		return ['id' => $id, 'front' => $front, 'back' => $back, 'suspended' => $suspended];
	}

	private function state(int $reps, int $lapses, float $difficulty = 5.0): array {
		return ['reps' => $reps, 'lapses' => $lapses, 'phase' => 2, 'difficulty' => $difficulty];
	}

	public function tests(): array {
		return [
			'empty deck is nodata' => function (): void {
				$r = DeckDoctor::diagnose([], []);
				$this->assertSame('nodata', $r['status']);
				$this->assertSame(0, $r['total']);
				$this->assertSame(null, $r['score']);
			},
			'healthy deck scores great' => function (): void {
				$cards = [];
				$states = [];
				for ($i = 1; $i <= 10; $i++) {
					$cards[] = $this->card($i, 'Question number ' . $i, 'Answer ' . $i);
					$states[$i] = $this->state(6, 0);
				}
				$r = DeckDoctor::diagnose($cards, $states);
				$this->assertSame('ok', $r['status']);
				$this->assertSame(100, $r['score']);
				$this->assertSame('great', $r['grade']);
				$this->assertSame(0, $r['leechCount']);
				$this->assertSame(0, $r['duplicateGroups']);
				$this->assertSame(0, $r['unseen']);
			},
			'leeches found by lapses or lapses on top of many reviews' => function (): void {
				$cards = [
					$this->card(1, 'Hard A', 'a'), $this->card(2, 'Hard B', 'b'), $this->card(3, 'Hard C', 'c'),
					$this->card(4, 'Easy', 'd'), $this->card(5, 'New', 'e'),
				];
				$states = [
					1 => $this->state(5, 4, 9.0),
					2 => $this->state(9, 3, 8.0),
					3 => $this->state(4, 2, 4.0),
					4 => $this->state(10, 1, 3.0),
				];
				$r = DeckDoctor::diagnose($cards, $states);
				$this->assertSame(2, $r['leechCount']);
				$this->assertSame(1, $r['leeches'][0]['id']);
				$this->assertSame(2, $r['leeches'][1]['id']);
				$this->assertSame(1, $r['unseen']);
				$this->assertTrue($r['score'] < 100);
			},
			'duplicates ignore case, spacing and trailing punctuation' => function (): void {
				$cards = [
					$this->card(1, 'Capital of Italy?', 'Rome'),
					$this->card(2, '  capital of   italy ', 'Rome'),
					$this->card(3, 'Unique', 'Something else'),
				];
				$r = DeckDoctor::diagnose($cards, [1 => $this->state(3, 0), 2 => $this->state(3, 0), 3 => $this->state(3, 0)]);
				$this->assertSame(1, $r['duplicateGroups']);
				$this->assertSame(1, $r['duplicateExtra']);
				$this->assertSame(2, $r['duplicates'][0]['count']);
				$this->assertSame([1, 2], $r['duplicates'][0]['ids']);
			},
			'giveaways and long fronts and suspended cards' => function (): void {
				$long = str_repeat('word ', 70);
				$cards = [
					$this->card(1, 'Paris', 'paris.'),
					$this->card(2, $long, 'answer'),
					$this->card(3, 'Paused', 'paused', true),
					$this->card(4, 'Normal', 'ok'),
				];
				$states = [1 => $this->state(2, 0), 2 => $this->state(2, 0), 3 => $this->state(2, 0), 4 => $this->state(2, 0)];
				$r = DeckDoctor::diagnose($cards, $states);
				$this->assertSame(1, $r['giveawayCount']);
				$this->assertSame(1, $r['longCount']);
				$this->assertSame(1, $r['suspended']);
				$this->assertSame(3, $r['active']);
				$this->assertSame(1, $r['giveaways'][0]['id']);
				$this->assertSame(2, $r['long'][0]['id']);
				$this->assertTrue(mb_strlen($r['long'][0]['front']) <= DeckDoctor::SNIPPET);
			},
			'grade drops with many leeches' => function (): void {
				$cards = [];
				$states = [];
				for ($i = 1; $i <= 10; $i++) {
					$cards[] = $this->card($i, 'Card ' . $i, 'Answer ' . $i);
					$states[$i] = $this->state(9, 6);
				}
				$r = DeckDoctor::diagnose($cards, $states);
				$this->assertSame('poor', $r['grade']);
				$this->assertTrue($r['score'] < 55);
				$this->assertTrue($r['leeches'][0]['heavy']);
			},
			'norm collapses whitespace and lowercases' => function (): void {
				$this->assertSame('hello world', DeckDoctor::norm("  Hello \n World. "));
				$this->assertSame('', DeckDoctor::norm('   '));
			},
		];
	}
}
