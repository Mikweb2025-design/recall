<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Service;

use OCA\Recall\Db\LiveStore;
use OCA\Recall\Db\Store;
use OCA\Recall\Domain\LiveLogic;
use OCP\IUserManager;
use OCP\IUserSession;
use OCP\Security\RateLimiting\ILimiter;

/**
 * Live-Quiz: the server is the only authority on time, correctness and score.
 * Players poll get(); the teacher advances with next(). Correct answers never leave
 * the server before the reveal phase.
 */
class Live {
	private const TTL = 6 * 3600;
	private const MISS_LIMIT = 12;
	private const MISS_PERIOD = 600;

	public function __construct(
		private LiveStore $live,
		private Store $store,
		private Access $access,
		private IUserManager $users,
		private ILimiter $limiter,
		private IUserSession $session,
	) {
	}

	private static function nowMs(): int {
		return (int)floor(microtime(true) * 1000);
	}

	/* ------------------------------------------------------------------ host */

	public function create(array $body): array {
		$uid = $this->access->uid();
		if ($uid === '') {
			throw new \RuntimeException('forbidden');
		}
		$classId = isset($body['classId']) && (int)$body['classId'] > 0 ? (int)$body['classId'] : null;
		if ($classId !== null) {
			$cls = $this->store->classRow($classId);
			if ($cls === null || (string)$cls['uid'] !== $uid) {
				throw new \RuntimeException('forbidden');
			}
		}
		/* Sources: one or more decks the host can read (all their cards), a selection of
		 * card ids from those decks, and extra items (own questions, library cards) sent as text. */
		$deckIds = array_values(array_unique(array_filter(array_map('intval', (array)($body['deckIds'] ?? [])))));
		if ($deckIds === [] && (int)($body['deckId'] ?? 0) > 0) {
			$deckIds = [(int)$body['deckId']];
		}
		$deckIds = array_slice($deckIds, 0, 20);
		$pool = [];
		foreach ($deckIds as $did) {
			if (!$this->access->canRead($did)) {
				throw new \RuntimeException('forbidden');
			}
			foreach ($this->store->cards($did, '', 1000, 0) as $c) {
				$pool[(int)$c['id']] = $c;
			}
		}
		$picked = array_values(array_filter(array_map('intval', (array)($body['cardIds'] ?? []))));
		$chosen = [];
		if ($picked !== []) {
			foreach ($picked as $cid) {
				if (isset($pool[$cid])) {
					$chosen[] = $pool[$cid];
				}
			}
		} else {
			$chosen = array_values($pool);
		}
		$extraId = -1;
		foreach (array_slice((array)($body['custom'] ?? []), 0, 200) as $it) {
			if (!is_array($it)) {
				continue;
			}
			$f = trim(mb_substr((string)($it['q'] ?? ''), 0, 300));
			$b = trim(mb_substr((string)($it['a'] ?? ''), 0, 200));
			if ($f !== '' && $b !== '') {
				$chosen[] = ['id' => $extraId--, 'front' => $f, 'back' => $b];
			}
		}
		$seconds = max(10, min(90, (int)($body['seconds'] ?? 20)));
		$max = max(1, count($chosen));
		$n = max(1, min(50, (int)($body['questions'] ?? min(10, $max)), $max));
		$ordered = ($body['order'] ?? 'random') === 'fixed';
		$distractors = array_merge(array_values($pool), $chosen);
		$questions = LiveLogic::buildQuestions($chosen, $n, $distractors, $ordered);
		if ($questions === []) {
			throw new \RuntimeException('not_enough_cards');
		}
		$deckId = $deckIds[0] ?? 0;
		$this->live->deleteOlderThan(time() - self::TTL);
		$id = null;
		$code = '';
		for ($i = 0; $i < 12 && $id === null; $i++) {
			$code = LiveLogic::code();
			$id = $this->live->insertLive([
				'classId' => $classId, 'deckId' => $deckId, 'uid' => $uid, 'code' => $code, 'seconds' => $seconds,
				'questions' => $questions, 'settings' => ['anonymous' => !empty($body['anonymous'])],
			]);
		}
		if ($id === null) {
			throw new \RuntimeException('try_again');
		}
		return ['id' => $id, 'code' => $code, 'total' => count($questions)];
	}

	public function next(string $code): array {
		$row = $this->hostRow($code);
		$row = $this->tick($row);
		$now = self::nowMs();
		$q = (int)$row['q_index'];
		$total = count($this->questions($row));
		switch ((string)$row['state']) {
			case 'lobby':
				/* Start even with nobody in the lobby: students can still join while it runs. */
				$this->live->advance((int)$row['id'], 'lobby', 0, ['state' => 'question', 'q_started_at' => $now + LiveLogic::COUNTDOWN_MS]);
				break;
			case 'question':
				$this->toReveal($row);
				break;
			case 'reveal':
				if ($q + 1 >= $total) {
					$this->live->advance((int)$row['id'], 'reveal', $q, ['state' => 'finished']);
				} else {
					$this->live->advance((int)$row['id'], 'reveal', $q, ['state' => 'question', 'q_index' => $q + 1, 'q_started_at' => $now + LiveLogic::COUNTDOWN_MS]);
				}
				break;
		}
		return $this->get($code);
	}

	public function end(string $code): array {
		$row = $this->hostRow($code);
		$this->live->advance((int)$row['id'], (string)$row['state'], (int)$row['q_index'], ['state' => 'finished']);
		return $this->get($code);
	}

	/* ---------------------------------------------------------------- players */

	public function join(string $code, string $nick, bool $asPlayer = false): array {
		$row = $this->load($code);
		$uid = $this->access->uid();
		if ((string)$row['uid'] === $uid && !$asPlayer) {
			return $this->get($code, $asPlayer);
		}
		$id = (int)$row['id'];
		$settings = $this->settings($row);
		$existing = $this->live->player($id, $uid);
		if ($existing === null) {
			if ((string)$row['state'] === 'finished') {
				throw new \RuntimeException('already_started');
			}
			$display = (string)($this->users->get($uid)?->getDisplayName() ?? $uid);
			$name = !empty($settings['anonymous'])
				? LiveLogic::nick($nick, LiveLogic::anonymousNick())
				: LiveLogic::nick($nick, $display);
			$base = $name;
			for ($i = 2; $i < 40 && $this->live->nickTaken($id, $name); $i++) {
				$name = mb_substr($base, 0, 17, 'UTF-8') . ' ' . $i;
			}
			$this->live->addPlayer($id, $uid, $name);
			$this->live->touch($id);
		}
		return $this->get($code, $asPlayer);
	}

	public function answer(string $code, mixed $choice, bool $asPlayer = false): array {
		$row = $this->tick($this->load($code));
		$uid = $this->access->uid();
		$id = (int)$row['id'];
		if ((string)$row['state'] !== 'question') {
			throw new \RuntimeException('closed');
		}
		if ($this->live->player($id, $uid) === null) {
			throw new \RuntimeException('not_joined');
		}
		$qs = $this->questions($row);
		$qi = (int)$row['q_index'];
		$q = $qs[$qi] ?? null;
		if ($q === null || !is_numeric($choice) || (int)$choice < 0 || (int)$choice >= count($q['options'])) {
			throw new \RuntimeException('invalid_choice');
		}
		$now = self::nowMs();
		$started = (int)$row['q_started_at'];
		$totalMs = (int)$row['q_seconds'] * 1000;
		if (!LiveLogic::answerWindowOpen($now, $started, $totalMs)) {
			throw new \RuntimeException('closed');
		}
		$player = $this->live->player($id, $uid);
		$choice = (int)$choice;
		$correct = $choice === (int)$q['correct'];
		$elapsed = max(0, $now - $started);
		$streak = $correct ? (int)$player['streak'] + 1 : 0;
		$points = $correct ? LiveLogic::points($elapsed, $totalMs, $streak) : 0;
		if (!$this->live->insertAnswer($id, $uid, $qi, $choice, $elapsed, $correct, $points)) {
			throw new \RuntimeException('already_answered');
		}
		$this->live->setScore($id, $uid, $points, $streak);
		return ['ok' => true];
	}

	/* ------------------------------------------------------------------ state */

	public function get(string $code, bool $asPlayer = false): array {
		$row = $this->tick($this->load($code));
		$uid = $this->access->uid();
		$id = (int)$row['id'];
		$isHost = (string)$row['uid'] === $uid && !$asPlayer;
		$state = (string)$row['state'];
		$qs = $this->questions($row);
		$qi = (int)$row['q_index'];
		$now = self::nowMs();
		$started = (int)$row['q_started_at'];
		$totalMs = (int)$row['q_seconds'] * 1000;
		$count = $this->live->playerCount($id);
		/* Somebody who only knows the code sees the lobby state; questions and names are for the host and joined players. */
		$joined = $isHost || $this->live->player($id, $uid) !== null;
		$board = [];
		foreach ($joined ? $this->live->top($id, 10) : [] as $i => $p) {
			$board[] = ['rank' => $i + 1, 'nick' => (string)$p['nick'], 'score' => (int)$p['score'], 'streak' => (int)$p['streak'], 'you' => (string)$p['uid'] === $uid];
		}
		$out = [
			'id' => $id,
			'code' => (string)$row['code'],
			'state' => $state,
			'isHost' => $isHost,
			'qIndex' => $qi,
			'total' => count($qs),
			'seconds' => (int)$row['q_seconds'],
			'anonymous' => !empty($this->settings($row)['anonymous']),
			'classId' => $row['class_id'] !== null ? (int)$row['class_id'] : null,
			'players' => $count,
			'serverNow' => $now,
			'leaderboard' => $board,
		];
		if ($state === 'lobby' && $joined) {
			$out['nicks'] = $this->live->nicks($id, 80);
		}
		if (($state === 'question' || $state === 'reveal') && $joined) {
			$q = $qs[$qi] ?? ['q' => '', 'options' => [], 'correct' => 0];
			$out['question'] = ['text' => $q['q'], 'options' => $q['options']];
			if ($state === 'question') {
				$out['countdownMs'] = max(0, $started - $now);
				$out['timeLeftMs'] = max(0, min($totalMs, $started + $totalMs - $now));
				if ($isHost) {
					$out['answered'] = count($this->live->answersFor($id, $qi));
				}
			} else {
				$counts = array_fill(0, count($q['options']), 0);
				foreach ($this->live->answersFor($id, $qi) as $a) {
					if (isset($counts[(int)$a['choice']])) {
						$counts[(int)$a['choice']]++;
					}
				}
				$out['question']['correct'] = (int)$q['correct'];
				$out['stats'] = ['counts' => $counts, 'answered' => array_sum($counts), 'players' => $count];
				$out['lastQuestion'] = $qi + 1 >= count($qs);
			}
		}
		if (!$isHost) {
			$me = $this->live->player($id, $uid);
			if ($me !== null) {
				$mine = ['joined' => true, 'nick' => (string)$me['nick'], 'score' => (int)$me['score'], 'streak' => (int)$me['streak'], 'rank' => $this->live->rank($id, (int)$me['score'])];
				if ($state === 'question' || $state === 'reveal') {
					$a = $this->live->answer($id, $uid, $qi);
					$mine['answered'] = $a !== null;
					if ($a !== null) {
						$mine['choice'] = (int)$a['choice'];
						if ($state === 'reveal') {
							$mine['correct'] = (bool)$a['correct'];
							$mine['points'] = (int)$a['points'];
						}
					}
				}
				$out['me'] = $mine;
			} else {
				$out['me'] = ['joined' => false];
			}
		}
		return $out;
	}

	/* ---------------------------------------------------------------- helpers */

	/**
	 * The 6-digit code is the only secret of a classless session, so wrong guesses are throttled per account:
	 * a student cannot walk through the 1,000,000 codes. Correct lookups (polling) are never counted.
	 */
	private function miss(): never {
		$user = $this->session->getUser();
		if ($user !== null) {
			try {
				$this->limiter->registerUserRequest('recall-live-miss', self::MISS_LIMIT, self::MISS_PERIOD, $user);
			} catch (\Exception $e) {
				if ($e instanceof \OCP\Security\RateLimiting\IRateLimitExceededException) {
					throw new \RuntimeException('rate_limited');
				}
				throw $e;
			}
		}
		throw new \RuntimeException('not_found');
	}

	private function load(string $code): array {
		if (!preg_match('/^\d{6}$/', $code)) {
			$this->miss();
		}
		$row = $this->live->byCode($code);
		if ($row === null || $this->access->uid() === '') {
			$this->miss();
		}
		$uid = $this->access->uid();
		if ((string)$row['uid'] !== $uid && $row['class_id'] !== null) {
			$cls = $this->store->classRow((int)$row['class_id']);
			$gid = $cls === null ? '' : (string)($cls['group_id'] ?? '');
			if ($gid !== '' && !in_array($gid, $this->access->groupsOf($uid), true)) {
				$this->miss();
			}
		}
		return $row;
	}

	private function hostRow(string $code): array {
		$row = $this->load($code);
		if ((string)$row['uid'] !== $this->access->uid()) {
			throw new \RuntimeException('forbidden');
		}
		return $row;
	}

	private function questions(array $row): array {
		$q = json_decode((string)($row['questions'] ?? ''), true);
		return is_array($q) ? array_values($q) : [];
	}

	private function settings(array $row): array {
		$s = json_decode((string)($row['settings'] ?? ''), true);
		return is_array($s) ? $s : [];
	}

	/** Lazy clock: closes the question when time is up or every player has answered. */
	private function tick(array $row): array {
		if ((string)$row['state'] !== 'question') {
			return $row;
		}
		$now = self::nowMs();
		$started = (int)$row['q_started_at'];
		if ($now < $started) {
			return $row;
		}
		$id = (int)$row['id'];
		$qi = (int)$row['q_index'];
		$over = $now >= $started + (int)$row['q_seconds'] * 1000;
		$players = $this->live->playerCount($id);
		$all = $players > 0 && count($this->live->answersFor($id, $qi)) >= $players;
		if ($over || $all) {
			$this->toReveal($row);
			return $this->live->byCode((string)$row['code']) ?? $row;
		}
		return $row;
	}

	private function toReveal(array $row): void {
		$id = (int)$row['id'];
		$qi = (int)$row['q_index'];
		if ($this->live->advance($id, 'question', $qi, ['state' => 'reveal']) > 0) {
			$this->live->resetStreaksWithoutAnswer($id, $qi);
		}
	}
}
