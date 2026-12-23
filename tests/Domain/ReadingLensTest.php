<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\ReadingLens;
use OCA\Recall\Tests\TestCase;

/** Reading Lens: which words of a text belong to which card. */
class ReadingLensTest extends TestCase {
	private function terms(string $front, string $back): array {
		return array_map(static fn (array $w): string => implode(' ', $w), ReadingLens::terms($front, $back));
	}

	private function found(string $text, array $cards): array {
		$terms = [];
		foreach ($cards as $id => [$front, $back]) {
			foreach (ReadingLens::terms($front, $back) as $words) {
				$terms[] = ['card' => $id, 'words' => $words];
			}
		}
		$scan = ReadingLens::scan($text, $terms);
		return array_map(static fn (array $m): array => [substr($text, $m['start'], $m['end'] - $m['start']), $m['cards'], $m['near']], $scan['matches']);
	}

	public function tests(): array {
		return [
			'terms drop articles, notes and alternatives are split' => function (): void {
				$this->assertSame(['hund', 'dog', 'hound'], $this->terms('der **Hund** (Tier)', 'the dog / a hound'));
				$this->assertSame(['maison', 'house', 'home'], $this->terms('la maison', 'house, home'));
			},
			'questions, sentences and function words are no terms' => function (): void {
				$this->assertSame(['paris'], $this->terms('What is the capital of France?', 'Paris'));
				$this->assertSame([], $this->found('Salz und Pfeffer', [1 => ['und', '?']]));
				$this->assertSame([], $this->terms('', '7'));
				$this->assertSame([], $this->terms('a long explanation that goes on and on for ever', ''));
			},
			'only the function words of the text’s own language are ignored' => function (): void {
				$this->assertSame([['Quelle', [1], false]], $this->found('Wir rasten an der Quelle und am See.', [1 => ['die Quelle', 'spring']]));
				$this->assertSame([], $this->found('Non sono quelle che cerco, ma le altre.', [1 => ['die Quelle', 'spring']]));
				$this->assertSame('it', ReadingLens::language(['non', 'sono', 'quelle', 'che']));
				$this->assertSame('de', ReadingLens::language([]));
			},
			'a cloze card is found by its gap only' => function (): void {
				$this->assertSame(['photosynthesis'], $this->terms('Plants use {{c1::photosynthesis::process}} daily', 'note'));
			},
			'the longest term wins and matches do not overlap' => function (): void {
				$r = $this->found('The French Revolution began. A revolution followed.', [1 => ['French Revolution', 'x y z?'], 2 => ['revolution', 'q?']]);
				$this->assertSame([['French Revolution', [1], false], ['revolution', [2], false]], $r);
			},
			'a term does not cross punctuation' => function (): void {
				$this->assertSame([], $this->found('He spoke French. Revolution came.', [1 => ['French Revolution', '?']]));
			},
			'common endings are matched and flagged' => function (): void {
				$this->assertSame([['Houses', [1], true]], $this->found('Houses burn', [1 => ['house', '?']]));
				$this->assertSame([['gatti', [1], true]], $this->found('i gatti', [1 => ['gatto', '?']]));
				$this->assertSame(0, ReadingLens::same('car', 'card'));
				$this->assertSame(0, ReadingLens::same('plan', 'planet'));
				$this->assertSame(0, ReadingLens::same('1789', '1788'));
				$this->assertSame(2, ReadingLens::same('été', 'été'));
			},
			'two cards with one term are both reported' => function (): void {
				$this->assertSame([['Zug', [1, 2], false]], $this->found('Zug', [1 => ['Zug', '?'], 2 => ['Zug', '?']]));
			},
			'words without a card are counted, function words and numbers are not' => function (): void {
				$scan = ReadingLens::scan("Der Vulkan spuckt Lava. Lava ist heiß und 2026 auch.\nAsche!", []);
				$this->assertSame('Lava', $scan['unknown'][0]['word']);
				$this->assertSame(2, $scan['unknown'][0]['count']);
				$this->assertSame('Der Vulkan spuckt Lava.', $scan['unknown'][0]['sentence']);
				$words = array_column($scan['unknown'], 'word');
				$this->assertSame(false, in_array('2026', $words, true));
				$this->assertSame(true, in_array('Asche', $words, true));
				$asche = $scan['unknown'][array_search('Asche', $words, true)];
				$this->assertSame('Asche!', $asche['sentence']);
			},
			'an empty text gives nothing' => function (): void {
				$this->assertSame(['matches' => [], 'words' => 0, 'unknown' => []], ReadingLens::scan('', []));
			},
		];
	}
}
