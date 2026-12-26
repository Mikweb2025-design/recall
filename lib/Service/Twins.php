<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCA\Recall\Domain\Fsrs;
use OCA\Recall\Domain\Text;
use OCA\Recall\Domain\TwinFinder;

/** Twin Cards of the decks the signed-in learner may read, ordered by their own memory. Read only. */
class Twins {
	public const MAX_CARDS = 8000;
	public const MAX_PAIRS = 600;
	public const MAX_GROUPS = 40;

	public function __construct(
		private Store $store,
		private Access $access,
	) {
	}

	public function find(int $deckId = 0, ?int $now = null): array {
		if ($deckId !== 0 && ($deckId < 0 || !$this->access->canRead($deckId))) {
			throw new \RuntimeException('forbidden');
		}
		$now ??= time();
		$ids = $deckId !== 0 ? [$deckId] : $this->access->readableDeckIds();

		$rows = $this->store->lensCards($ids, self::MAX_CARDS + 1);
		$limited = count($rows) > self::MAX_CARDS;
		$cards = [];
		$byDeck = [];
		foreach (array_slice($rows, 0, self::MAX_CARDS) as $c) {
			$cards[(int)$c['id']] = $c;
			$byDeck[(int)$c['deck_id']][] = $c;
		}

		$pairs = [];
		foreach ($byDeck as $list) {
			array_push($pairs, ...TwinFinder::pairs($list));
		}

		$wanted = [];
		foreach ($pairs as $p) {
			$wanted[$p['a']] = true;
			$wanted[$p['b']] = true;
		}
		$states = $this->store->statesForCards($this->access->uid(), array_keys($wanted));
		$fsrs = new Fsrs();
		$info = [];
		$faces = [];
		foreach (array_keys($wanted) as $id) {
			$s = $states[$id] ?? null;
			$seen = $s !== null && (int)($s['last_review'] ?? 0) > 0;
			$r = $seen ? $fsrs->retrievability(($now - (int)$s['last_review']) / 86400, (float)$s['stability']) : null;
			[$q, $a] = TwinFinder::faces((string)$cards[$id]['front'], (string)$cards[$id]['back']);
			$info[$id] = [
				'id' => $id,
				'q' => Text::truncate($q, 240),
				'a' => Text::truncate($a, 240),
				'recall' => $r === null ? null : round($r, 3),
				'lapses' => $seen ? (int)$s['lapses'] : 0,
			];
			$faces[$id] = [TwinFinder::normalize($q), TwinFinder::normalize($a)];
		}
		$risk = static fn (array $c): float => $c['recall'] === null
			? 0.15
			: 1 - $c['recall'] + 0.4 * min(4, $c['lapses']);
		foreach ($pairs as &$p) {
			$p['heat'] = $risk($info[$p['a']]) + $risk($info[$p['b']]) + $p['sim'];
		}
		unset($p);
		usort($pairs, static fn (array $x, array $y): int => $y['heat'] <=> $x['heat']);
		$total = count($pairs);
		$pairs = array_slice($pairs, 0, self::MAX_PAIRS);

		$titles = [];
		foreach ($this->store->decksByIds($ids) as $id => $d) {
			$titles[(int)$id] = (string)$d['title'];
		}

		$groups = [];
		foreach (TwinFinder::group($pairs, $faces) as $g) {
			$top = $g['pairs'][0];
			foreach ($g['pairs'] as $p) {
				if ($p['heat'] > $top['heat']) {
					$top = $p;
				}
			}
			$keys = [];
			foreach ($g['pairs'] as $p) {
				if ($p['side'] === $top['side']) {
					$keys[$p['a']] = $p['ka'];
					$keys[$p['b']] = $p['kb'];
				}
			}
			$members = [];
			$lapses = 0;
			$seen = 0;
			foreach ($g['cards'] as $id) {
				$c = $info[$id];
				/* a card that joined through the other side shows that side's full line */
				$c['word'] = $keys[$id] ?? Text::truncate($faces[$id][$top['side'] === 'a' ? 1 : 0], TwinFinder::MAX_CORE);
				$lapses += $c['lapses'];
				$seen += $c['recall'] === null ? 0 : 1;
				$members[] = $c;
			}
			$deck = (int)$cards[$g['cards'][0]]['deck_id'];
			$groups[] = [
				'deck' => $deck,
				'title' => $titles[$deck] ?? '',
				'edit' => $this->access->canEdit($deck),
				'side' => $top['side'],
				'status' => $lapses > 0 ? 'tripping' : ($seen === count($members) ? 'studied' : 'ahead'),
				'lapses' => $lapses,
				'heat' => round($top['heat'], 3),
				'cards' => $members,
			];
		}
		$rank = ['tripping' => 0, 'studied' => 1, 'ahead' => 2];
		usort($groups, static fn (array $x, array $y): int => [$rank[$x['status']], $y['heat']] <=> [$rank[$y['status']], $x['heat']]);

		return [
			'status' => $cards === [] ? 'nocards' : ($groups === [] ? 'none' : 'ok'),
			'searched' => count($cards),
			'found' => count($groups),
			'tripping' => count(array_filter($groups, static fn (array $g): bool => $g['status'] === 'tripping')),
			'groups' => array_slice($groups, 0, self::MAX_GROUPS),
			'cardsCut' => $limited,
			'pairsCut' => $total > self::MAX_PAIRS,
		];
	}
}
