<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Db;

use OCP\DB\Exception as DbException;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IDBConnection;

/** Database access of the Live-Quiz. Sessions are ephemeral; see deleteOlderThan(). */
class LiveStore {
	public function __construct(private IDBConnection $db) {
	}

	private function one(IQueryBuilder $q): ?array {
		$r = $q->executeQuery();
		$row = $r->fetch();
		$r->closeCursor();
		return $row === false ? null : $row;
	}

	private function all(IQueryBuilder $q): array {
		$r = $q->executeQuery();
		$rows = $r->fetchAll();
		$r->closeCursor();
		return $rows;
	}

	public function insertLive(array $d): ?int {
		$now = time();
		$q = $this->db->getQueryBuilder();
		$q->insert('recall_live')
			->setValue('class_id', $q->createNamedParameter($d['classId'], $d['classId'] === null ? IQueryBuilder::PARAM_NULL : IQueryBuilder::PARAM_INT))
			->setValue('deck_id', $q->createNamedParameter((int)$d['deckId'], IQueryBuilder::PARAM_INT))
			->setValue('uid', $q->createNamedParameter((string)$d['uid']))
			->setValue('code', $q->createNamedParameter((string)$d['code']))
			->setValue('state', $q->createNamedParameter('lobby'))
			->setValue('q_index', $q->createNamedParameter(0, IQueryBuilder::PARAM_INT))
			->setValue('q_started_at', $q->createNamedParameter(0, IQueryBuilder::PARAM_INT))
			->setValue('q_seconds', $q->createNamedParameter((int)$d['seconds'], IQueryBuilder::PARAM_INT))
			->setValue('questions', $q->createNamedParameter(json_encode($d['questions'], JSON_UNESCAPED_UNICODE)))
			->setValue('settings', $q->createNamedParameter(json_encode($d['settings'], JSON_UNESCAPED_UNICODE)))
			->setValue('created_at', $q->createNamedParameter($now, IQueryBuilder::PARAM_INT))
			->setValue('updated_at', $q->createNamedParameter($now, IQueryBuilder::PARAM_INT));
		try {
			$q->executeStatement();
		} catch (DbException $e) {
			if ($e->getReason() === DbException::REASON_UNIQUE_CONSTRAINT_VIOLATION) {
				return null; /* code collision: caller retries with a new code */
			}
			throw $e;
		}
		return (int)$q->getLastInsertId();
	}

	public function byCode(string $code): ?array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_live')->where($q->expr()->eq('code', $q->createNamedParameter($code)));
		return $this->one($q);
	}

	/**
	 * Atomic state change: applies $set only while the row is still in $state / $qIndex.
	 * @return int affected rows (0 = somebody else already advanced it)
	 */
	public function advance(int $id, string $state, int $qIndex, array $set): int {
		$q = $this->db->getQueryBuilder();
		$q->update('recall_live')->set('updated_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT));
		foreach ($set as $k => $v) {
			$q->set($k, $q->createNamedParameter($v, is_int($v) ? IQueryBuilder::PARAM_INT : IQueryBuilder::PARAM_STR));
		}
		$q->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('state', $q->createNamedParameter($state)))
			->andWhere($q->expr()->eq('q_index', $q->createNamedParameter($qIndex, IQueryBuilder::PARAM_INT)));
		return (int)$q->executeStatement();
	}

	public function touch(int $id): void {
		$q = $this->db->getQueryBuilder();
		$q->update('recall_live')->set('updated_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT))
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
	}

	/* ---------------------------------------------------------------- players */

	public function player(int $liveId, string $uid): ?array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_live_players')
			->where($q->expr()->eq('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('uid', $q->createNamedParameter($uid)));
		return $this->one($q);
	}

	public function addPlayer(int $liveId, string $uid, string $nick): void {
		$q = $this->db->getQueryBuilder();
		$q->insert('recall_live_players')
			->setValue('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT))
			->setValue('uid', $q->createNamedParameter($uid))
			->setValue('nick', $q->createNamedParameter($nick))
			->setValue('score', $q->createNamedParameter(0, IQueryBuilder::PARAM_INT))
			->setValue('streak', $q->createNamedParameter(0, IQueryBuilder::PARAM_INT))
			->setValue('joined_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT));
		try {
			$q->executeStatement();
		} catch (DbException $e) {
			if ($e->getReason() !== DbException::REASON_UNIQUE_CONSTRAINT_VIOLATION) {
				throw $e;
			}
		}
	}

	public function renamePlayer(int $liveId, string $uid, string $nick): void {
		$q = $this->db->getQueryBuilder();
		$q->update('recall_live_players')->set('nick', $q->createNamedParameter($nick))
			->where($q->expr()->eq('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('uid', $q->createNamedParameter($uid)));
		$q->executeStatement();
	}

	public function nickTaken(int $liveId, string $nick): bool {
		$q = $this->db->getQueryBuilder();
		$q->select('id')->from('recall_live_players')
			->where($q->expr()->eq('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('nick', $q->createNamedParameter($nick)))->setMaxResults(1);
		return $this->one($q) !== null;
	}

	public function playerCount(int $liveId): int {
		$q = $this->db->getQueryBuilder();
		$q->select($q->func()->count('*', 'n'))->from('recall_live_players')
			->where($q->expr()->eq('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT)));
		$r = $q->executeQuery();
		$n = (int)$r->fetchOne();
		$r->closeCursor();
		return $n;
	}

	/** @return array[] players by score desc */
	public function top(int $liveId, int $limit): array {
		$q = $this->db->getQueryBuilder();
		$q->select('uid', 'nick', 'score', 'streak')->from('recall_live_players')
			->where($q->expr()->eq('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT)))
			->orderBy('score', 'DESC')->addOrderBy('joined_at', 'ASC')->addOrderBy('id', 'ASC')
			->setMaxResults($limit);
		return $this->all($q);
	}

	public function rank(int $liveId, int $score): int {
		$q = $this->db->getQueryBuilder();
		$q->select($q->func()->count('*', 'n'))->from('recall_live_players')
			->where($q->expr()->eq('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->gt('score', $q->createNamedParameter($score, IQueryBuilder::PARAM_INT)));
		$r = $q->executeQuery();
		$n = (int)$r->fetchOne();
		$r->closeCursor();
		return $n + 1;
	}

	public function setScore(int $liveId, string $uid, int $add, int $streak): void {
		$q = $this->db->getQueryBuilder();
		$q->update('recall_live_players')
			->set('score', $q->createFunction('score + ' . (int)$add))
			->set('streak', $q->createNamedParameter($streak, IQueryBuilder::PARAM_INT))
			->where($q->expr()->eq('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('uid', $q->createNamedParameter($uid)));
		$q->executeStatement();
	}

	/** Players who skipped question $qIndex lose their streak. */
	public function resetStreaksWithoutAnswer(int $liveId, int $qIndex): void {
		$answered = [];
		foreach ($this->answersFor($liveId, $qIndex) as $a) {
			$answered[] = (string)$a['uid'];
		}
		$q = $this->db->getQueryBuilder();
		$q->update('recall_live_players')->set('streak', $q->createNamedParameter(0, IQueryBuilder::PARAM_INT))
			->where($q->expr()->eq('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT)));
		if ($answered !== []) {
			$q->andWhere($q->expr()->notIn('uid', $q->createNamedParameter($answered, IQueryBuilder::PARAM_STR_ARRAY)));
		}
		$q->executeStatement();
	}

	/** @return string[] nicks in join order (lobby) */
	public function nicks(int $liveId, int $limit): array {
		$q = $this->db->getQueryBuilder();
		$q->select('nick')->from('recall_live_players')
			->where($q->expr()->eq('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT)))
			->orderBy('id', 'DESC')->setMaxResults($limit);
		return array_map(static fn (array $r): string => (string)$r['nick'], $this->all($q));
	}

	/* ---------------------------------------------------------------- answers */

	public function insertAnswer(int $liveId, string $uid, int $qIndex, int $choice, int $ms, bool $correct, int $points): bool {
		$q = $this->db->getQueryBuilder();
		$q->insert('recall_live_answers')
			->setValue('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT))
			->setValue('uid', $q->createNamedParameter($uid))
			->setValue('q_index', $q->createNamedParameter($qIndex, IQueryBuilder::PARAM_INT))
			->setValue('choice', $q->createNamedParameter($choice, IQueryBuilder::PARAM_INT))
			->setValue('ms', $q->createNamedParameter($ms, IQueryBuilder::PARAM_INT))
			->setValue('correct', $q->createNamedParameter($correct ? 1 : 0, IQueryBuilder::PARAM_INT))
			->setValue('points', $q->createNamedParameter($points, IQueryBuilder::PARAM_INT));
		try {
			$q->executeStatement();
			return true;
		} catch (DbException $e) {
			if ($e->getReason() === DbException::REASON_UNIQUE_CONSTRAINT_VIOLATION) {
				return false;
			}
			throw $e;
		}
	}

	public function answer(int $liveId, string $uid, int $qIndex): ?array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_live_answers')
			->where($q->expr()->eq('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->eq('q_index', $q->createNamedParameter($qIndex, IQueryBuilder::PARAM_INT)));
		return $this->one($q);
	}

	public function answersFor(int $liveId, int $qIndex): array {
		$q = $this->db->getQueryBuilder();
		$q->select('uid', 'choice', 'correct', 'points')->from('recall_live_answers')
			->where($q->expr()->eq('live_id', $q->createNamedParameter($liveId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('q_index', $q->createNamedParameter($qIndex, IQueryBuilder::PARAM_INT)));
		return $this->all($q);
	}

	/* ---------------------------------------------------------------- cleanup */

	/** Removes sessions untouched since $cutoff (unix seconds) with their players and answers. */
	public function deleteOlderThan(int $cutoff): void {
		$q = $this->db->getQueryBuilder();
		$q->select('id')->from('recall_live')->where($q->expr()->lt('updated_at', $q->createNamedParameter($cutoff, IQueryBuilder::PARAM_INT)));
		$ids = array_map(static fn (array $r): int => (int)$r['id'], $this->all($q));
		foreach (array_chunk($ids, 200) as $chunk) {
			foreach (['recall_live_answers', 'recall_live_players', 'recall_live'] as $t) {
				$d = $this->db->getQueryBuilder();
				$col = $t === 'recall_live' ? 'id' : 'live_id';
				$d->delete($t)->where($d->expr()->in($col, $d->createNamedParameter($chunk, IQueryBuilder::PARAM_INT_ARRAY)));
				$d->executeStatement();
			}
		}
	}
}
