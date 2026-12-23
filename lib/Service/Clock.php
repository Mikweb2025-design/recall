<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\Store;
use OCA\Recall\Domain\MemoryClock;
use OCA\Recall\Domain\Text;

/** Memory Clock: only the signed-in learner's own answers, only from decks they may still read. */
class Clock {
	public const DAYS = 365;
	public const MAX_ROWS = 20000;

	public function __construct(
		private Store $store,
		private Access $access,
	) {
	}

	public function report(int $deckId = 0, string $timezone = '', ?int $now = null): array {
		if ($deckId !== 0 && ($deckId < 0 || !$this->access->canRead($deckId))) {
			throw new \RuntimeException('forbidden');
		}
		$now ??= time();
		$uid = $this->access->uid();
		$ids = $deckId !== 0 ? [$deckId] : $this->access->readableDeckIds();
		$tz = self::zone($timezone);

		$rows = [];
		foreach ($this->store->reviewLog($uid, $ids, $now - self::DAYS * 86400, self::MAX_ROWS) as $r) {
			$rows[] = [
				'card' => (int)$r['card_id'],
				'deck' => (int)$r['deck_id'],
				'rating' => (int)$r['rating'],
				'pause' => (int)$r['prev_interval'],
				'stability' => (float)$r['stability'],
				'at' => (int)$r['reviewed_at'],
				'ms' => (int)$r['elapsed_ms'],
			];
		}
		$report = MemoryClock::analyze($rows, $tz);

		/* name the cards behind each hour; a deleted card still counts, it just is not listed */
		$wanted = [];
		foreach ($report['hours'] as $hour) {
			foreach ($hour['recent'] as $a) {
				$wanted[$a['card']] = true;
			}
		}
		$cards = $wanted === [] ? [] : $this->store->cardsByIds(array_keys($wanted));
		$byId = [];
		foreach ($cards as $c) {
			$byId[(int)$c['id']] = $c;
		}
		$editable = [];
		foreach ($report['hours'] as &$hour) {
			$list = [];
			foreach ($hour['recent'] as $a) {
				$card = $byId[$a['card']] ?? null;
				if ($card === null || (int)$card['deck_id'] !== $a['deck']) {
					continue;
				}
				$editable[$a['deck']] ??= $this->access->canEdit($a['deck']);
				$list[] = $a + ['front' => self::label((string)$card['front']), 'edit' => $editable[$a['deck']]];
			}
			$hour['recent'] = $list;
		}
		unset($hour);

		return $report + ['deckId' => $deckId, 'timezone' => $tz->getName(), 'periodDays' => self::DAYS];
	}

	private static function zone(string $name): \DateTimeZone {
		if ($name !== '' && strlen($name) <= 64 && in_array($name, \DateTimeZone::listIdentifiers(\DateTimeZone::ALL_WITH_BC), true)) {
			return new \DateTimeZone($name);
		}
		return new \DateTimeZone('UTC');
	}

	private static function label(string $front): string {
		$s = preg_replace('/\{\{c\d+::.*?\}\}/su', '[…]', $front) ?? $front;
		$s = preg_replace('/\*\*([^*]+)\*\*/u', '$1', $s) ?? $s;
		$s = preg_replace('/`([^`]+)`/u', '$1', $s) ?? $s;
		$s = trim(preg_replace('/\s+/u', ' ', $s) ?? $s);
		return Text::truncate($s, 120);
	}
}
