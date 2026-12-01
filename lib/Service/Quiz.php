<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCA\Recall\Domain\QuizPaper;

/** Builds a printable A4 quiz: selected cards, answers at the end. */
class Quiz {
	public function __construct(
		private Store $store,
		private Access $access,
	) {
	}

	/**
	 * @param array{mode?:string,count?:int,tags?:string,seed?:int,title?:string,answers?:bool,columns?:int} $options
	 * @return array{title:string,cards:array<int,array{front:string,back:string}>,html:string,count:int}
	 */
	public function build(int $deckId, array $options = []): array {
		if (!$this->access->canRead($deckId)) {
			throw new \RuntimeException('forbidden');
		}
		$deck = $this->store->deck($deckId);
		if ($deck === null || $deck['deleted_at'] !== null) {
			throw new \RuntimeException('not_found');
		}
		$mode = in_array($options['mode'] ?? '', ['weak', 'random', 'tag'], true) ? (string)$options['mode'] : 'weak';
		$count = max(1, min(50, (int)($options['count'] ?? 10)));
		$seed = (int)($options['seed'] ?? random_int(1, 1 << 30));
		$tags = array_values(array_filter(array_map('trim', explode(',', (string)($options['tags'] ?? '')))));
		$title = ($options['title'] ?? null) !== null && ($options['title'] ?? null) !== ''
			? (string)$options['title']
			: (string)$deck['title'];

		$cards = $this->select($deckId, $mode, $count, $tags);
		$items = array_map(static fn (array $c): array => [
			'front' => (string)$c['front'],
			'back' => (string)$c['back'],
			'tags' => (string)($c['tags'] ?? ''),
		], $cards);
		$paper = new QuizPaper([
			'title' => $title,
			'answers' => !isset($options['answers']) || $options['answers'] === true || $options['answers'] === 1 || $options['answers'] === '1' || $options['answers'] === 'true',
			'language' => (string)($deck['lang'] ?? 'de'),
			'count' => $count,
			'seed' => $seed,
			'columns' => (int)($options['columns'] ?? 1),
		]);
		$html = $paper->html($items);
		return ['title' => $title, 'cards' => $items, 'html' => $html, 'count' => count($items), 'seed' => $seed];
	}

	/** @param string[] $tags */
	private function select(int $deckId, string $mode, int $count, array $tags): array {
		if ($mode === 'weak') {
			$weak = $this->store->weakCards($deckId, time() - 90 * 86400, $count);
			if ($weak !== []) {
				return array_map(static fn (array $row): array => $row['card'], $weak);
			}
			$mode = 'random';
		}
		$cards = $this->store->cards($deckId);
		if ($tags !== []) {
			$cards = array_values(array_filter($cards, static function (array $c) use ($tags): bool {
				$own = array_map('trim', explode(',', mb_strtolower((string)($c['tags'] ?? ''))));
				foreach ($tags as $t) {
					if (in_array(mb_strtolower($t), $own, true)) {
						return true;
					}
				}
				return false;
			}));
		}
		if ($mode === 'random') {
			shuffle($cards);
		}
		return array_slice($cards, 0, $count);
	}
}
