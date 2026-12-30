<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\BlankPage;
use OCA\Recall\Tests\TestCase;

class BlankPageTest extends TestCase {
	private const NOW = 1798675200; /* 2026-12-31 */

	private static function card(int $id, string $front, string $back): array {
		return ['id' => $id, 'front' => $front, 'back' => $back];
	}

	private static function state(float $stability, int $ago, array $more = []): array {
		return $more + ['stability' => $stability, 'lapses' => 1, 'last_review' => self::NOW - $ago * 86400, 'suspended' => 0];
	}

	public function tests(): array {
		return [
			'no cards, one card' => function (): void {
				$this->assertSame([], BlankPage::build([], [], self::NOW));
				$r = BlankPage::build([self::card(1, 'When was the storming of the Bastille?', '1789')], [], self::NOW);
				$this->assertSame([['1789']], $r[0]['terms']);
				$this->assertSame(null, $r[0]['recall']);
				$this->assertSame(0, $r[0]['lapses']);
				$this->assertSame('1789', $r[0]['a']);
			},
			'recall comes from the own state, also across the year end; suspended cards are left out' => function (): void {
				$cards = [self::card(1, 'dog', 'der Hund'), self::card(2, 'cat', 'die Katze'), self::card(3, 'cow', 'die Kuh')];
				$r = BlankPage::build($cards, [
					1 => self::state(10.0, 0),
					2 => self::state(10.0, 400),
					3 => self::state(10.0, 1, ['suspended' => 1]),
				], self::NOW);
				$this->assertSame(2, count($r));
				$this->assertSame(1.0, $r[0]['recall']);
				$this->assertSame(true, $r[1]['recall'] > 0 && $r[1]['recall'] < 0.9);
				$this->assertSame(1, $r[1]['lapses']);
				$this->assertSame([['dog'], ['hund']], $r[0]['terms']);
			},
			'a term shared by too many cards proves nothing' => function (): void {
				$cards = [];
				foreach (['der Baum', 'der Ast', 'das Blatt', 'die Wurzel'] as $i => $w) {
					$cards[] = self::card($i + 1, $w, 'Pflanze');
				}
				$r = BlankPage::build($cards, [], self::NOW);
				$this->assertSame([['baum']], $r[0]['terms']);
				$r = BlankPage::build(array_slice($cards, 0, 3), [], self::NOW);
				$this->assertSame([['baum'], ['pflanze']], $r[0]['terms']);
			},
			'long answers have no term, cloze cards use their gaps' => function (): void {
				$r = BlankPage::build([
					self::card(1, 'Why?', 'Because the king had called the estates and then tried to send them home again'),
					self::card(2, '{{c1::Paris}} is the capital of {{c2::France}}', ''),
				], [], self::NOW);
				$this->assertSame([], $r[0]['terms']);
				$this->assertSame([['paris'], ['france']], $r[1]['terms']);
				$this->assertSame('[…] is the capital of […]', $r[1]['q']);
				$this->assertSame('Paris is the capital of France', $r[1]['a']);
			},
		];
	}
}
