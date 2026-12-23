<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCA\Recall\Domain\Fsrs;
use OCA\Recall\Domain\ReadingLens;
use OCA\Recall\Domain\Text;

/**
 * Reading Lens: a pasted text against the cards the signed-in learner may read, with their own FSRS
 * states. The text is analysed in memory and never stored.
 */
class Lens {
	public const MAX_CARDS = 20000;

	public function __construct(
		private Store $store,
		private Access $access,
	) {
	}

	public function analyze(string $text, int $deckId = 0, ?int $now = null): array {
		if ($deckId !== 0 && ($deckId < 0 || !$this->access->canRead($deckId))) {
			throw new \RuntimeException('forbidden');
		}
		$now ??= time();
		if (!mb_check_encoding($text, 'UTF-8')) {
			throw new \RuntimeException('invalid_text');
		}
		$text = str_replace(["\r\n", "\r"], "\n", $text);
		$cut = mb_strlen($text, 'UTF-8') > ReadingLens::MAX_TEXT;
		if ($cut) {
			$text = mb_substr($text, 0, ReadingLens::MAX_TEXT, 'UTF-8');
		}
		$text = trim($text);
		if ($text === '') {
			throw new \RuntimeException('empty_text');
		}

		$ids = $deckId !== 0 ? [$deckId] : $this->access->readableDeckIds();
		$cards = [];
		$terms = [];
		$rows = $this->store->lensCards($ids, self::MAX_CARDS + 1);
		$limited = count($rows) > self::MAX_CARDS;
		foreach (array_slice($rows, 0, self::MAX_CARDS) as $c) {
			$id = (int)$c['id'];
			$cards[$id] = $c;
			foreach (ReadingLens::terms((string)$c['front'], (string)$c['back']) as $words) {
				$terms[] = ['card' => $id, 'words' => $words];
			}
		}

		$scan = ReadingLens::scan($text, $terms);
		$wanted = [];
		foreach ($scan['matches'] as $m) {
			foreach ($m['cards'] as $id) {
				$wanted[$id] = true;
			}
		}
		$states = $this->store->statesForCards($this->access->uid(), array_keys($wanted));
		$fsrs = new Fsrs();
		/* several cards may carry one term: the one the learner remembers best speaks for it */
		$recall = static function (int $id) use ($states, $fsrs, $now): float {
			$s = $states[$id] ?? null;
			if ($s === null || (int)($s['last_review'] ?? 0) <= 0) {
				return -1.0;
			}
			return $fsrs->retrievability(($now - (int)$s['last_review']) / 86400, (float)$s['stability']);
		};

		$found = [];
		$slot = [];
		$marks = [];
		foreach ($scan['matches'] as $m) {
			$pick = null;
			$best = -2.0;
			foreach ($m['cards'] as $id) {
				$p = $recall($id);
				if ($p > $best) {
					[$pick, $best] = [$id, $p];
				}
			}
			$k = $pick . '|' . $m['term'];
			if (!isset($slot[$k])) {
				$slot[$k] = count($found);
				$card = $cards[$pick];
				$state = $states[$pick] ?? null;
				$seen = $state !== null && (int)($state['last_review'] ?? 0) > 0;
				$found[] = [
					'card' => $pick,
					'deck' => (int)$card['deck_id'],
					'term' => $m['term'],
					'question' => self::question((string)$card['front']),
					'answer' => self::answer((string)$card['front'], (string)$card['back']),
					'stability' => $seen ? (float)$state['stability'] : null,
					'last' => $seen ? (int)$state['last_review'] : null,
					'suspended' => !empty($state['suspended']),
					'count' => 0,
				];
			}
			$found[$slot[$k]]['count']++;
			$marks[] = [$m['start'], $m['end'], ['i' => $slot[$k]] + ($m['near'] ? ['near' => true] : [])];
		}

		$unknown = [];
		foreach ($scan['unknown'] as $u => $w) {
			foreach ($w['at'] as [$start, $end]) {
				$marks[] = [$start, $end, ['u' => $u]];
			}
			$unknown[] = ['word' => $w['word'], 'count' => $w['count'], 'sentence' => $w['sentence']];
		}
		usort($marks, static fn (array $a, array $b): int => $a[0] <=> $b[0]);

		$parts = [];
		$pos = 0;
		foreach ($marks as [$start, $end, $mark]) {
			if ($start > $pos) {
				$parts[] = substr($text, $pos, $start - $pos);
			}
			$parts[] = ['t' => substr($text, $start, $end - $start)] + $mark;
			$pos = $end;
		}
		if ($pos < strlen($text)) {
			$parts[] = substr($text, $pos);
		}

		$decks = [];
		foreach ($this->store->decksByIds($ids) as $id => $d) {
			$decks[] = ['id' => (int)$id, 'title' => (string)$d['title'], 'edit' => $this->access->canEdit((int)$id)];
		}

		return [
			'status' => $cards === [] ? 'nocards' : ($found === [] ? 'nomatch' : 'ok'),
			'now' => $now,
			'curve' => Fsrs::curve(),
			'words' => $scan['words'],
			'parts' => $parts,
			'terms' => $found,
			'unknown' => $unknown,
			'decks' => $decks,
			'textCut' => $cut,
			'cardsCut' => $limited,
		];
	}

	/** The question side as the warm-up shows it; cloze gaps stay gaps. */
	private static function question(string $front): string {
		$s = preg_replace('/\{\{c\d+::.*?\}\}/su', '[…]', $front) ?? $front;
		return Text::truncate($s, 600);
	}

	private static function answer(string $front, string $back): string {
		if (str_contains($front, '{{c')) {
			$back = trim(ReadingLens::reveal($front) . "\n\n" . $back);
		}
		return Text::truncate($back, 600);
	}
}
