<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Tests\Service;

use OCA\Recall\Service\Access;
use OCA\Recall\Service\Lens;
use OCA\Recall\Tests\TestCase;

/** Reading Lens: only readable decks, only the learner's own states. */
class LensTest extends TestCase {
	private FakeStore $store;
	private FakeSession $session;
	private Lens $lens;
	private int $now = 1800000000;

	private function setup(): void {
		$this->store = new FakeStore();
		$this->session = new FakeSession();
		$this->lens = new Lens($this->store, new Access($this->store, new FakeGroups(['bob' => ['klasse']], [], ['klasse']), $this->session));
		$this->store->addDeck('alice', 1);
		$this->store->addDeck('dave', 2);
		$this->store->addCard(1, 10, 'Vulkan', 'volcano');
		$this->store->addCard(1, 11, 'Asche', 'ash');
		$this->store->addCard(2, 20, 'Lava', 'lava');
		$this->store->addCard(1, 12, 'Stein', 'the {{c1::rock}}');
		$this->store->addShareRow(1, 'group', 'klasse', 'learn');
		$this->store->lensStates['alice'] = [10 => ['stability' => 30, 'last_review' => $this->now - 86400, 'suspended' => 0]];
	}

	private function status(callable $fn): string {
		try {
			$fn();
			return 'ok';
		} catch (\RuntimeException $e) {
			return $e->getMessage();
		}
	}

	private function text(array $r): string {
		return implode('', array_map(static fn ($p): string => is_string($p) ? $p : $p['t'], $r['parts']));
	}

	public function tests(): array {
		return [
			'foreign, unknown and negative decks are refused' => function (): void {
				$this->setup();
				$this->session->as('bob');
				$this->assertSame('forbidden', $this->status(fn () => $this->lens->analyze('x', 2)));
				$this->assertSame('forbidden', $this->status(fn () => $this->lens->analyze('x', 999)));
				$this->assertSame('forbidden', $this->status(fn () => $this->lens->analyze('x', -1)));
				$this->assertSame('empty_text', $this->status(fn () => $this->lens->analyze("  \n ", 1)));
				$this->assertSame('invalid_text', $this->status(fn () => $this->lens->analyze("\xff\xfe", 1)));
			},
			'a learner sees no foreign card and nobody else’s state' => function (): void {
				$this->setup();
				$this->session->as('bob');
				$r = $this->lens->analyze('Vulkan, Lava und Asche.', 0, $this->now);
				$this->assertSame(['vulkan', 'asche'], array_column($r['terms'], 'term'));
				$this->assertSame(null, $r['terms'][0]['last']);
				$this->assertSame('Lava', $r['unknown'][0]['word']);
				$this->assertSame(false, $r['decks'][0]['edit']);
				$this->assertSame('Vulkan, Lava und Asche.', $this->text($r));
			},
			'own states come with the term, occurrences are counted, umlauts stay whole' => function (): void {
				$this->setup();
				$this->session->as('alice');
				$r = $this->lens->analyze("Über den Vulkan: Vulkane, Gänse.\r\nVulkan", 1, $this->now);
				$this->assertSame('ok', $r['status']);
				$this->assertSame(3, $r['terms'][0]['count']);
				$this->assertSame($this->now - 86400, $r['terms'][0]['last']);
				$this->assertSame("Über den Vulkan: Vulkane, Gänse.\nVulkan", $this->text($r));
			},
			'no cards, no match and an overlong text are said' => function (): void {
				$this->setup();
				$this->session->as('erin');
				$this->assertSame('nocards', $this->lens->analyze('Vulkan', 0, $this->now)['status']);
				$this->session->as('alice');
				$this->assertSame('nomatch', $this->lens->analyze('Nichts davon', 0, $this->now)['status']);
				$r = $this->lens->analyze(str_repeat('ä ', 15000), 1, $this->now);
				$this->assertSame(true, $r['textCut']);
			},
			'a cloze card asks with the gap and answers with it' => function (): void {
				$this->setup();
				$this->session->as('alice');
				$this->store->addCard(1, 13, 'Der {{c1::Krater}} raucht', 'oben');
				$t = $this->lens->analyze('Krater', 1, $this->now)['terms'][0];
				$this->assertSame('Der […] raucht', $t['question']);
				$this->assertSame("Der Krater raucht\n\noben", $t['answer']);
			},
		];
	}
}
