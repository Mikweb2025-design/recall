<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Db;

use OCP\DB\Exception as DbException;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IDBConnection;

/**
 * All database access of Recall. Every query that returns personal data is filtered
 * by the user id: decks are read through ShareService, which checks the permission.
 */
class Store {
	public function __construct(private IDBConnection $db) {
	}

	/* ------------------------------------------------------------------ decks */

	public function createDeck(string $uid, array $d): int {
		$now = time();
		$q = $this->db->getQueryBuilder();
		$q->insert('recall_decks')
			->setValue('uid', $q->createNamedParameter($uid))
			->setValue('title', $q->createNamedParameter((string)$d['title']))
			->setValue('description', $q->createNamedParameter((string)($d['description'] ?? '')))
			->setValue('lang', $q->createNamedParameter((string)($d['lang'] ?? 'de')))
			->setValue('topic', $q->createNamedParameter((string)($d['topic'] ?? '')))
			->setValue('color', $q->createNamedParameter((string)($d['color'] ?? '#0d9488')))
			->setValue('daily_limit', $q->createNamedParameter((int)($d['dailyLimit'] ?? 100), IQueryBuilder::PARAM_INT))
			->setValue('school_type', $q->createNamedParameter((string)($d['schoolType'] ?? '')))
			->setValue('grade', $q->createNamedParameter((string)($d['grade'] ?? '')))
			->setValue('subject', $q->createNamedParameter((string)($d['subject'] ?? '')))
			->setValue('created_at', $q->createNamedParameter($now, IQueryBuilder::PARAM_INT))
			->setValue('updated_at', $q->createNamedParameter($now, IQueryBuilder::PARAM_INT));
		$q->executeStatement();
		return (int)$q->getLastInsertId();
	}

	public function updateDeck(int $id, array $d): void {
		$q = $this->db->getQueryBuilder();
		$q->update('recall_decks')
			->set('title', $q->createNamedParameter((string)$d['title']))
			->set('description', $q->createNamedParameter((string)($d['description'] ?? '')))
			->set('lang', $q->createNamedParameter((string)($d['lang'] ?? 'de')))
			->set('topic', $q->createNamedParameter((string)($d['topic'] ?? '')))
			->set('color', $q->createNamedParameter((string)($d['color'] ?? '#0d9488')))
			->set('daily_limit', $q->createNamedParameter((int)($d['dailyLimit'] ?? 100), IQueryBuilder::PARAM_INT))
			->set('school_type', $q->createNamedParameter((string)($d['schoolType'] ?? '')))
			->set('grade', $q->createNamedParameter((string)($d['grade'] ?? '')))
			->set('subject', $q->createNamedParameter((string)($d['subject'] ?? '')))
			->set('updated_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT))
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
	}

	/* ---------------------------------------------------------------- classes */

	public function classesOf(string $uid): array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_classes')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->isNull('deleted_at'))
			->orderBy('name', 'ASC');
		$res = $q->executeQuery();
		$out = $res->fetchAll();
		$res->closeCursor();
		return $out;
	}

	/** @param string[] $gids @return array[] classes whose student group is one of $gids */
	public function classesByGroups(array $gids): array {
		$gids = array_values(array_filter($gids, static fn ($g) => $g !== ''));
		if ($gids === []) {
			return [];
		}
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_classes')
			->where($q->expr()->in('group_id', $q->createNamedParameter($gids, IQueryBuilder::PARAM_STR_ARRAY)))
			->andWhere($q->expr()->isNull('deleted_at'))
			->orderBy('name', 'ASC');
		$res = $q->executeQuery();
		$out = $res->fetchAll();
		$res->closeCursor();
		return $out;
	}

	/** @param int[] $deckIds @return array<string,array{reviews:int,correct:int}> per learner since $since */
	public function weeklyByUser(array $deckIds, int $since): array {
		if ($deckIds === []) {
			return [];
		}
		$q = $this->db->getQueryBuilder();
		$q->select('uid')
			->selectAlias($q->createFunction('COUNT(*)'), 'n')
			->selectAlias($q->createFunction('SUM(CASE WHEN rating >= 2 THEN 1 ELSE 0 END)'), 'ok')
			->from('recall_reviews')
			->where($q->expr()->in('deck_id', $q->createNamedParameter($deckIds, IQueryBuilder::PARAM_INT_ARRAY)))
			->andWhere($q->expr()->gte('reviewed_at', $q->createNamedParameter($since, IQueryBuilder::PARAM_INT)))
			->groupBy('uid');
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[(string)$r['uid']] = ['reviews' => (int)$r['n'], 'correct' => (int)$r['ok']];
		}
		$res->closeCursor();
		return $out;
	}

	/** Cards answered "again" most often in these decks since $since (teacher view). */
	public function hardCards(array $deckIds, int $since, int $limit = 8): array {
		if ($deckIds === []) {
			return [];
		}
		$q = $this->db->getQueryBuilder();
		$q->select('r.card_id')
			->selectAlias($q->createFunction('SUM(CASE WHEN r.rating = 1 THEN 1 ELSE 0 END)'), 'again')
			->selectAlias($q->createFunction('COUNT(*)'), 'total')
			->selectAlias($q->createFunction('COUNT(DISTINCT r.uid)'), 'learners')
			->from('recall_reviews', 'r')
			->where($q->expr()->in('r.deck_id', $q->createNamedParameter($deckIds, IQueryBuilder::PARAM_INT_ARRAY)))
			->andWhere($q->expr()->gte('r.reviewed_at', $q->createNamedParameter($since, IQueryBuilder::PARAM_INT)))
			->groupBy('r.card_id')
			->orderBy('again', 'DESC')
			->setMaxResults(max(1, min(30, $limit * 3)));
		$res = $q->executeQuery();
		$rows = [];
		while ($r = $res->fetch()) {
			if ((int)$r['again'] > 0) {
				$rows[(int)$r['card_id']] = ['again' => (int)$r['again'], 'total' => (int)$r['total'], 'learners' => (int)$r['learners']];
			}
		}
		$res->closeCursor();
		if ($rows === []) {
			return [];
		}
		$cards = $this->cardsByIds(array_keys($rows));
		$out = [];
		foreach ($rows as $id => $r) {
			if (!isset($cards[$id])) {
				continue;
			}
			$out[] = $r + ['cardId' => $id, 'deckId' => (int)$cards[$id]['deck_id'], 'front' => mb_substr((string)$cards[$id]['front'], 0, 140), 'back' => mb_substr((string)$cards[$id]['back'], 0, 140)];
		}
		usort($out, static fn ($a, $b) => [$b['again'] / max(1, $b['total']), $b['again']] <=> [$a['again'] / max(1, $a['total']), $a['again']]);
		return array_slice($out, 0, $limit);
	}

	public function classRow(int $id): ?array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_classes')
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->isNull('deleted_at'));
		$r = $q->executeQuery()->fetch();
		return $r === false ? null : $r;
	}

	public function saveClass(?int $id, string $uid, array $c): int {
		$q = $this->db->getQueryBuilder();
		$now = time();
		$vals = [
			'name' => (string)$c['name'], 'school_type' => (string)$c['schoolType'], 'grade' => (string)$c['grade'],
			'subject' => (string)$c['subject'], 'group_id' => (string)$c['groupId'], 'exam_at' => (string)$c['examAt'],
			'settings' => json_encode($c['settings'], JSON_UNESCAPED_UNICODE), 'topics' => json_encode($c['topics'], JSON_UNESCAPED_UNICODE),
		];
		if ($id === null) {
			$q->insert('recall_classes')->setValue('uid', $q->createNamedParameter($uid))
				->setValue('created_at', $q->createNamedParameter($now, IQueryBuilder::PARAM_INT))
				->setValue('updated_at', $q->createNamedParameter($now, IQueryBuilder::PARAM_INT));
			foreach ($vals as $k => $v) {
				$q->setValue($k, $q->createNamedParameter($v));
			}
			$q->executeStatement();
			return (int)$q->getLastInsertId();
		}
		$q->update('recall_classes')->set('updated_at', $q->createNamedParameter($now, IQueryBuilder::PARAM_INT));
		foreach ($vals as $k => $v) {
			$q->set($k, $q->createNamedParameter($v));
		}
		$q->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
		return $id;
	}

	public function deleteClass(int $id): void {
		$q = $this->db->getQueryBuilder();
		$q->update('recall_classes')->set('deleted_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT))
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
		$u = $this->db->getQueryBuilder();
		$u->update('recall_decks')->set('class_id', $u->createNamedParameter(null, IQueryBuilder::PARAM_NULL))
			->where($u->expr()->eq('class_id', $u->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$u->executeStatement();
	}

	/** @return array[] decks assigned to a class */
	public function decksOfClass(int $classId): array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_decks')
			->where($q->expr()->eq('class_id', $q->createNamedParameter($classId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->isNull('deleted_at'))
			->orderBy('title', 'ASC');
		$res = $q->executeQuery();
		$out = $res->fetchAll();
		$res->closeCursor();
		return $out;
	}

	public function setDeckClass(int $deckId, ?int $classId, ?int $dailyLimit = null): void {
		$q = $this->db->getQueryBuilder();
		$q->update('recall_decks')
			->set('class_id', $q->createNamedParameter($classId, $classId === null ? IQueryBuilder::PARAM_NULL : IQueryBuilder::PARAM_INT))
			->where($q->expr()->eq('id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)));
		if ($dailyLimit !== null) {
			$q->set('daily_limit', $q->createNamedParameter($dailyLimit, IQueryBuilder::PARAM_INT));
		}
		$q->executeStatement();
	}

	public function deleteDeck(int $id): void {
		$q = $this->db->getQueryBuilder();
		$q->update('recall_decks')
			->set('deleted_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT))
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
	}

	public function restoreDeck(int $id): void {
		$q = $this->db->getQueryBuilder();
		$q->update('recall_decks')
			->set('deleted_at', $q->createNamedParameter(null, IQueryBuilder::PARAM_NULL))
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
	}

	public function deck(int $id): ?array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_decks')
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$r = $q->executeQuery()->fetch();
		return $r === false ? null : $r;
	}

	/** @return array[] decks owned by the user */
	public function ownedDecks(string $uid): array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_decks')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->isNull('deleted_at'))
			->orderBy('updated_at', 'DESC');
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[] = $r;
		}
		$res->closeCursor();
		return $out;
	}

	/** @param int[] $ids */
	public function decksByIds(array $ids): array {
		$ids = array_values(array_filter(array_map('intval', $ids)));
		if ($ids === []) {
			return [];
		}
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_decks')
			->where($q->expr()->in('id', $q->createNamedParameter($ids, IQueryBuilder::PARAM_INT_ARRAY)))
			->andWhere($q->expr()->isNull('deleted_at'));
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[(int)$r['id']] = $r;
		}
		$res->closeCursor();
		return $out;
	}

	/* ------------------------------------------------------------------ cards */

	public function cardCount(int $deckId): int {
		$q = $this->db->getQueryBuilder();
		$q->select($q->func()->count('id', 'n'))->from('recall_cards')
			->where($q->expr()->eq('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)));
		$n = $q->executeQuery()->fetchOne();
		return (int)$n;
	}

	/** @return array[] */
	public function cards(int $deckId, string $search = '', int $limit = 500, int $offset = 0): array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_cards')
			->where($q->expr()->eq('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->orderBy('position', 'ASC')->addOrderBy('id', 'ASC')
			->setMaxResults(max(1, min(1000, $limit)))
			->setFirstResult(max(0, $offset));
		if ($search !== '') {
			$q->andWhere($q->expr()->orX(
				$q->expr()->iLike('front', $q->createNamedParameter('%' . $search . '%')),
				$q->expr()->iLike('back', $q->createNamedParameter('%' . $search . '%')),
				$q->expr()->iLike('tags', $q->createNamedParameter('%' . $search . '%'))
			));
		}
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[] = $r;
		}
		$res->closeCursor();
		return $out;
	}

	/** Id and question of the first cards in deck order (Memory Garden); answers are not loaded. */
	public function cardFronts(int $deckId, int $limit): array {
		$q = $this->db->getQueryBuilder();
		$q->select('id', 'front')->from('recall_cards')
			->where($q->expr()->eq('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->orderBy('position', 'ASC')->addOrderBy('id', 'ASC')
			->setMaxResults(max(1, $limit));
		$res = $q->executeQuery();
		$out = $res->fetchAll();
		$res->closeCursor();
		return $out;
	}

	public function card(int $id): ?array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_cards')
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$r = $q->executeQuery()->fetch();
		return $r === false ? null : $r;
	}

	/**
	 * Both sides of the cards of several decks (Reading Lens).
	 * @param int[] $deckIds
	 */
	public function lensCards(array $deckIds, int $limit): array {
		$out = [];
		foreach (array_chunk(array_values($deckIds), 900) as $chunk) {
			if (count($out) >= $limit) {
				break;
			}
			$q = $this->db->getQueryBuilder();
			$q->select('id', 'deck_id', 'front', 'back')->from('recall_cards')
				->where($q->expr()->in('deck_id', $q->createNamedParameter($chunk, IQueryBuilder::PARAM_INT_ARRAY)))
				->orderBy('id', 'ASC')
				->setMaxResults($limit - count($out));
			$res = $q->executeQuery();
			while ($r = $res->fetch()) {
				$out[] = $r;
			}
			$res->closeCursor();
		}
		return $out;
	}

	/**
	 * One learner's states for the given cards, keyed by card id.
	 * @param int[] $cardIds
	 */
	public function statesForCards(string $uid, array $cardIds): array {
		$out = [];
		foreach (array_chunk(array_values($cardIds), 900) as $chunk) {
			$q = $this->db->getQueryBuilder();
			$q->select('card_id', 'stability', 'lapses', 'last_review', 'suspended')->from('recall_states')
				->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
				->andWhere($q->expr()->in('card_id', $q->createNamedParameter($chunk, IQueryBuilder::PARAM_INT_ARRAY)));
			$res = $q->executeQuery();
			while ($r = $res->fetch()) {
				$out[(int)$r['card_id']] = $r;
			}
			$res->closeCursor();
		}
		return $out;
	}

	public function cardsByIds(array $ids): array {
		$ids = array_values(array_filter(array_map('intval', $ids)));
		if ($ids === []) {
			return [];
		}
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_cards')
			->where($q->expr()->in('id', $q->createNamedParameter($ids, IQueryBuilder::PARAM_INT_ARRAY)));
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[(int)$r['id']] = $r;
		}
		$res->closeCursor();
		return $out;
	}

	public function insertCard(int $deckId, string $front, string $back, string $tags, string $checksum, string $source = 'manual'): ?int {
		$now = time();
		$q = $this->db->getQueryBuilder();
		$q->select('id')->from('recall_cards')
			->where($q->expr()->eq('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('checksum', $q->createNamedParameter($checksum)));
		if ($q->executeQuery()->fetchOne() !== false) {
			return null;
		}
		$q = $this->db->getQueryBuilder();
		$q->select($q->func()->max('position'))->from('recall_cards')
			->where($q->expr()->eq('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)));
		$pos = (int)$q->executeQuery()->fetchOne();
		$q = $this->db->getQueryBuilder();
		$q->insert('recall_cards')
			->setValue('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT))
			->setValue('front', $q->createNamedParameter($front))
			->setValue('back', $q->createNamedParameter($back))
			->setValue('tags', $q->createNamedParameter($tags))
			->setValue('source', $q->createNamedParameter($source))
			->setValue('checksum', $q->createNamedParameter($checksum))
			->setValue('position', $q->createNamedParameter($pos + 1, IQueryBuilder::PARAM_INT))
			->setValue('created_at', $q->createNamedParameter($now, IQueryBuilder::PARAM_INT))
			->setValue('updated_at', $q->createNamedParameter($now, IQueryBuilder::PARAM_INT));
		$q->executeStatement();
		return (int)$q->getLastInsertId();
	}

	public function updateCard(int $id, string $front, string $back, string $tags): void {
		$q = $this->db->getQueryBuilder();
		$q->update('recall_cards')
			->set('front', $q->createNamedParameter($front))
			->set('back', $q->createNamedParameter($back))
			->set('tags', $q->createNamedParameter($tags))
			->set('checksum', $q->createNamedParameter(\OCA\Recall\Domain\Validator::checksum($front)))
			->set('updated_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT))
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
	}

	public function deleteCard(int $id): void {
		$q = $this->db->getQueryBuilder();
		$q->delete('recall_cards')->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
		$q = $this->db->getQueryBuilder();
		$q->delete('recall_states')->where($q->expr()->eq('card_id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
	}

	/* ------------------------------------------------------------------ states */

	public function state(string $uid, int $cardId): ?array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_states')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->eq('card_id', $q->createNamedParameter($cardId, IQueryBuilder::PARAM_INT)));
		$r = $q->executeQuery()->fetch();
		return $r === false ? null : $r;
	}

	/** @return array<int,array> keyed by card id */
	public function statesForDeck(string $uid, int $deckId): array {
		$q = $this->db->getQueryBuilder();
		$q->select('s.*')->from('recall_states', 's')
			->innerJoin('s', 'recall_cards', 'c', $q->expr()->eq('c.id', 's.card_id'))
			->where($q->expr()->eq('s.uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->eq('c.deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)));
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[(int)$r['card_id']] = $r;
		}
		$res->closeCursor();
		return $out;
	}

	public function dueCards(string $uid, int $deckId, int $now, int $limit = 500): array {
		$q = $this->db->getQueryBuilder();
		$q->select('s.card_id', 's.due_at', 's.phase', 's.stability', 's.last_review')->from('recall_states', 's')
			->innerJoin('s', 'recall_cards', 'c', $q->expr()->eq('c.id', 's.card_id'))
			->where($q->expr()->eq('s.uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->eq('c.deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('s.suspended', $q->createNamedParameter(0, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->lte('s.due_at', $q->createNamedParameter($now, IQueryBuilder::PARAM_INT)))
			->orderBy('s.due_at', 'ASC')
			->setMaxResults($limit);
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[] = [
				'id' => (int)$r['card_id'],
				'dueAt' => (int)$r['due_at'],
				'phase' => (int)$r['phase'],
				'stability' => (float)$r['stability'],
				'lastReview' => (int)$r['last_review'] > 0 ? (int)$r['last_review'] : null,
			];
		}
		$res->closeCursor();
		return $out;
	}

	/** Cards of the deck that have no state for this user yet. */
	public function newCards(string $uid, int $deckId, int $limit = 500): array {
		$q = $this->db->getQueryBuilder();
		$q->select('c.id')->from('recall_cards', 'c')
			->leftJoin('c', 'recall_states', 's', $q->expr()->andX(
				$q->expr()->eq('s.card_id', 'c.id'),
				$q->expr()->eq('s.uid', $q->createNamedParameter($uid))
			))
			->where($q->expr()->eq('c.deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->isNull('s.id'))
			->orderBy('c.position', 'ASC')->addOrderBy('c.id', 'ASC')
			->setMaxResults($limit);
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[] = ['id' => (int)$r['id']];
		}
		$res->closeCursor();
		return $out;
	}

	public function saveState(string $uid, int $cardId, array $s): void {
		$existing = $this->state($uid, $cardId);
		$q = $this->db->getQueryBuilder();
		if ($existing === null) {
			$q->insert('recall_states')
				->setValue('uid', $q->createNamedParameter($uid))
				->setValue('card_id', $q->createNamedParameter($cardId, IQueryBuilder::PARAM_INT))
				->setValue('stability', $q->createNamedParameter((float)$s['stability'], IQueryBuilder::PARAM_STR))
				->setValue('difficulty', $q->createNamedParameter((float)$s['difficulty'], IQueryBuilder::PARAM_STR))
				->setValue('reps', $q->createNamedParameter((int)$s['reps'], IQueryBuilder::PARAM_INT))
				->setValue('lapses', $q->createNamedParameter((int)$s['lapses'], IQueryBuilder::PARAM_INT))
				->setValue('phase', $q->createNamedParameter((int)$s['phase'], IQueryBuilder::PARAM_INT))
				->setValue('due_at', $q->createNamedParameter((int)$s['dueAt'], IQueryBuilder::PARAM_INT))
				->setValue('last_review', $q->createNamedParameter((int)$s['lastReview'], IQueryBuilder::PARAM_INT))
				->setValue('suspended', $q->createNamedParameter((int)($s['suspended'] ?? 0), IQueryBuilder::PARAM_INT));
		} else {
			$q->update('recall_states')
				->set('stability', $q->createNamedParameter((float)$s['stability'], IQueryBuilder::PARAM_STR))
				->set('difficulty', $q->createNamedParameter((float)$s['difficulty'], IQueryBuilder::PARAM_STR))
				->set('reps', $q->createNamedParameter((int)$s['reps'], IQueryBuilder::PARAM_INT))
				->set('lapses', $q->createNamedParameter((int)$s['lapses'], IQueryBuilder::PARAM_INT))
				->set('phase', $q->createNamedParameter((int)$s['phase'], IQueryBuilder::PARAM_INT))
				->set('due_at', $q->createNamedParameter((int)$s['dueAt'], IQueryBuilder::PARAM_INT))
				->set('last_review', $q->createNamedParameter((int)$s['lastReview'], IQueryBuilder::PARAM_INT))
				->set('suspended', $q->createNamedParameter((int)($s['suspended'] ?? 0), IQueryBuilder::PARAM_INT))
				->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
				->andWhere($q->expr()->eq('card_id', $q->createNamedParameter($cardId, IQueryBuilder::PARAM_INT)));
		}
		$q->executeStatement();
	}

	public function suspendState(string $uid, int $cardId, bool $suspended): void {
		if ($this->state($uid, $cardId) === null) {
			$this->saveState($uid, $cardId, ['stability' => 0.0, 'difficulty' => 0.0, 'reps' => 0, 'lapses' => 0, 'phase' => 0, 'dueAt' => 0, 'lastReview' => 0, 'suspended' => $suspended ? 1 : 0]);
			return;
		}
		$q = $this->db->getQueryBuilder();
		$q->update('recall_states')
			->set('suspended', $q->createNamedParameter($suspended ? 1 : 0, IQueryBuilder::PARAM_INT))
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->eq('card_id', $q->createNamedParameter($cardId, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
	}

	/* ------------------------------------------------------------------ reviews */

	public function insertReview(string $uid, int $cardId, int $deckId, int $rating, int $elapsedMs, int $prevInterval, int $nextInterval, float $stability, float $difficulty, string $clientId, int $reviewedAt): ?int {
		/* The idempotency key is scoped to the user: another account sending the same id can never swallow this answer. */
		$clientId = substr(sha1($uid . '|' . $clientId), 0, 36);
		$q = $this->db->getQueryBuilder();
		$q->select('id')->from('recall_reviews')
			->where($q->expr()->eq('client_id', $q->createNamedParameter($clientId)));
		if ($q->executeQuery()->fetchOne() !== false) {
			return null;
		}
		$q = $this->db->getQueryBuilder();
		$q->insert('recall_reviews')
			->setValue('uid', $q->createNamedParameter($uid))
			->setValue('card_id', $q->createNamedParameter($cardId, IQueryBuilder::PARAM_INT))
			->setValue('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT))
			->setValue('rating', $q->createNamedParameter($rating, IQueryBuilder::PARAM_INT))
			->setValue('elapsed_ms', $q->createNamedParameter($elapsedMs, IQueryBuilder::PARAM_INT))
			->setValue('prev_interval', $q->createNamedParameter($prevInterval, IQueryBuilder::PARAM_INT))
			->setValue('next_interval', $q->createNamedParameter($nextInterval, IQueryBuilder::PARAM_INT))
			->setValue('stability', $q->createNamedParameter($stability, IQueryBuilder::PARAM_STR))
			->setValue('difficulty', $q->createNamedParameter($difficulty, IQueryBuilder::PARAM_STR))
			->setValue('client_id', $q->createNamedParameter($clientId))
			->setValue('reviewed_at', $q->createNamedParameter($reviewedAt, IQueryBuilder::PARAM_INT));
		try {
			$q->executeStatement();
		} catch (DbException $e) {
			if ($e->getReason() === DbException::REASON_UNIQUE_CONSTRAINT_VIOLATION) {
				return null; /* two requests with the same key raced: the other one won */
			}
			throw $e;
		}
		return (int)$q->getLastInsertId();
	}

	public function reviewsSince(string $uid, int $fromTs): int {
		$q = $this->db->getQueryBuilder();
		$q->select($q->func()->count('id', 'n'))->from('recall_reviews')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->gte('reviewed_at', $q->createNamedParameter($fromTs, IQueryBuilder::PARAM_INT)));
		return (int)$q->executeQuery()->fetchOne();
	}

	/** @return array{due:int,new:int,done:int} per deck for today, in one query each */
	public function todayCounts(string $uid, int $deckId, int $fromTs, int $now): array {
		$q = $this->db->getQueryBuilder();
		$q->select($q->func()->count('s.id', 'n'))->from('recall_states', 's')
			->innerJoin('s', 'recall_cards', 'c', $q->expr()->eq('c.id', 's.card_id'))
			->where($q->expr()->eq('s.uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->eq('c.deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('s.suspended', $q->createNamedParameter(0, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->lte('s.due_at', $q->createNamedParameter($now, IQueryBuilder::PARAM_INT)));
		$due = (int)$q->executeQuery()->fetchOne();

		$q = $this->db->getQueryBuilder();
		$q->select($q->func()->count('r.id', 'n'))->from('recall_reviews', 'r')
			->where($q->expr()->eq('r.uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->eq('r.deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->gte('r.reviewed_at', $q->createNamedParameter($fromTs, IQueryBuilder::PARAM_INT)));
		$done = (int)$q->executeQuery()->fetchOne();

		$q = $this->db->getQueryBuilder();
		$q->select('c.id')->from('recall_cards', 'c')
			->leftJoin('c', 'recall_states', 's', $q->expr()->andX(
				$q->expr()->eq('s.card_id', 'c.id'),
				$q->expr()->eq('s.uid', $q->createNamedParameter($uid))
			))
			->where($q->expr()->eq('c.deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->isNull('s.id'));
		$new = (int)$q->executeQuery()->fetchOne();

		return ['due' => $due, 'new' => $new, 'done' => $done];
	}

	/** @return array<int,array{day:string,reviews:int,correct:int,minutes:int,new_cards:int}> */
	public function daily(string $uid, int $days = 400): array {
		$q = $this->db->getQueryBuilder();
		$from = gmdate('Y-m-d', time() - $days * 86400);
		$q->select('*')->from('recall_daily')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->gte('day', $q->createNamedParameter($from)))
			->orderBy('day', 'ASC');
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[] = [
				'day' => (string)$r['day'], 'reviews' => (int)$r['reviews'], 'correct' => (int)$r['correct'],
				'minutes' => (int)$r['minutes'], 'new' => (int)$r['new_cards'],
			];
		}
		$res->closeCursor();
		return $out;
	}

	public function bumpDaily(string $uid, string $day, int $reviews, int $correct, int $minutes, int $newCards): void {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_daily')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->eq('day', $q->createNamedParameter($day)));
		$r = $q->executeQuery()->fetch();
		if ($r === false) {
			$q = $this->db->getQueryBuilder();
			$q->insert('recall_daily')
				->setValue('uid', $q->createNamedParameter($uid))
				->setValue('day', $q->createNamedParameter($day))
				->setValue('reviews', $q->createNamedParameter($reviews, IQueryBuilder::PARAM_INT))
				->setValue('correct', $q->createNamedParameter($correct, IQueryBuilder::PARAM_INT))
				->setValue('minutes', $q->createNamedParameter($minutes, IQueryBuilder::PARAM_INT))
				->setValue('new_cards', $q->createNamedParameter($newCards, IQueryBuilder::PARAM_INT));
			$q->executeStatement();
			return;
		}
		$q = $this->db->getQueryBuilder();
		$q->update('recall_daily')
			->set('reviews', $q->createNamedParameter((int)$r['reviews'] + $reviews, IQueryBuilder::PARAM_INT))
			->set('correct', $q->createNamedParameter((int)$r['correct'] + $correct, IQueryBuilder::PARAM_INT))
			->set('minutes', $q->createNamedParameter((int)$r['minutes'] + $minutes, IQueryBuilder::PARAM_INT))
			->set('new_cards', $q->createNamedParameter((int)$r['new_cards'] + $newCards, IQueryBuilder::PARAM_INT))
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->eq('day', $q->createNamedParameter($day)));
		$q->executeStatement();
	}

	/** Aggregates for the teacher dashboard: per card, how many learners got it wrong. */
	public function cardStats(int $deckId, int $fromTs): array {
		$out = [];
		foreach ([false, true] as $onlyAgain) {
			$q = $this->db->getQueryBuilder();
			$q->select('r.card_id')->selectAlias($q->func()->count('r.id'), 'n')
				->from('recall_reviews', 'r')
				->where($q->expr()->eq('r.deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
				->andWhere($q->expr()->gte('r.reviewed_at', $q->createNamedParameter($fromTs, IQueryBuilder::PARAM_INT)))
				->groupBy('r.card_id');
			if ($onlyAgain) {
				$q->andWhere($q->expr()->eq('r.rating', $q->createNamedParameter(1, IQueryBuilder::PARAM_INT)));
			}
			$res = $q->executeQuery();
			while ($r = $res->fetch()) {
				$id = (int)$r['card_id'];
				$out[$id] ??= ['reviews' => 0, 'again' => 0];
				$out[$id][$onlyAgain ? 'again' : 'reviews'] = (int)$r['n'];
			}
			$res->closeCursor();
		}
		return $out;
	}

	/** @return array[] one row per learner: uid, reviews, correct, last */
	public function classRows(int $deckId, int $fromTs): array {
		$q = $this->db->getQueryBuilder();
		$q->select('r.uid')
			->selectAlias($q->func()->count('r.id'), 'n')
			->selectAlias($q->func()->max('r.reviewed_at'), 'last')
			->from('recall_reviews', 'r')
			->where($q->expr()->eq('r.deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->gte('r.reviewed_at', $q->createNamedParameter($fromTs, IQueryBuilder::PARAM_INT)))
			->groupBy('r.uid');
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[] = ['uid' => (string)$r['uid'], 'reviews' => (int)$r['n'], 'correct' => 0, 'last' => (int)$r['last']];
		}
		$res->closeCursor();
		foreach ($out as &$row) {
			$q = $this->db->getQueryBuilder();
			$q->select($q->func()->count('r.id', 'n'))->from('recall_reviews', 'r')
				->where($q->expr()->eq('r.deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
				->andWhere($q->expr()->eq('r.uid', $q->createNamedParameter($row['uid'])))
				->andWhere($q->expr()->gte('r.reviewed_at', $q->createNamedParameter($fromTs, IQueryBuilder::PARAM_INT)))
				->andWhere($q->expr()->gte('r.rating', $q->createNamedParameter(2, IQueryBuilder::PARAM_INT)));
			$row['correct'] = (int)$q->executeQuery()->fetchOne();
		}
		unset($row);
		usort($out, static fn (array $a, array $b): int => $b['reviews'] <=> $a['reviews']);
		return $out;
	}

	public function learnerCount(int $deckId, int $fromTs): int {
		$q = $this->db->getQueryBuilder();
		$q->selectAlias(
			$q->createFunction('COUNT(DISTINCT r.uid)'),
			'n'
		)->from('recall_reviews', 'r')
			->where($q->expr()->eq('r.deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->gte('r.reviewed_at', $q->createNamedParameter($fromTs, IQueryBuilder::PARAM_INT)));
		return (int)$q->executeQuery()->fetchOne();
	}

	public function reviewsForDeckSince(string $uid, int $deckId, int $fromTs): array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_reviews')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
			->andWhere($q->expr()->eq('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->gte('reviewed_at', $q->createNamedParameter($fromTs, IQueryBuilder::PARAM_INT)))
			->orderBy('reviewed_at', 'ASC');
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[] = $r;
		}
		$res->closeCursor();
		return $out;
	}

	/** The newest $limit answers of one user in these decks, returned oldest first. */
	public function reviewLog(string $uid, array $deckIds, int $fromTs, int $limit): array {
		if ($deckIds === []) {
			return [];
		}
		$out = [];
		foreach (array_chunk(array_values($deckIds), 900) as $chunk) {
			$q = $this->db->getQueryBuilder();
			$q->select('id', 'card_id', 'deck_id', 'rating', 'prev_interval', 'stability', 'reviewed_at', 'elapsed_ms')
				->from('recall_reviews')
				->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
				->andWhere($q->expr()->gte('reviewed_at', $q->createNamedParameter($fromTs, IQueryBuilder::PARAM_INT)))
				->andWhere($q->expr()->in('deck_id', $q->createNamedParameter($chunk, IQueryBuilder::PARAM_INT_ARRAY)))
				->orderBy('reviewed_at', 'DESC')
				->addOrderBy('id', 'DESC')
				->setMaxResults($limit);
			$res = $q->executeQuery();
			while ($r = $res->fetch()) {
				$out[] = $r;
			}
			$res->closeCursor();
		}
		usort($out, static fn (array $a, array $b): int => [(int)$a['reviewed_at'], (int)$a['id']] <=> [(int)$b['reviewed_at'], (int)$b['id']]);
		return array_slice($out, -$limit);
	}

	/* ------------------------------------------------------------------ shares */

	public function shares(int $deckId): array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_shares')
			->where($q->expr()->eq('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->orderBy('id', 'ASC');
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[] = $r;
		}
		$res->closeCursor();
		return $out;
	}

	public function insertShare(int $deckId, string $kind, string $target, string $role, string $by): int {
		$q = $this->db->getQueryBuilder();
		$q->select('id')->from('recall_shares')
			->where($q->expr()->eq('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('kind', $q->createNamedParameter($kind)))
			->andWhere($q->expr()->eq('target', $q->createNamedParameter($target)));
		$existing = $q->executeQuery()->fetchOne();
		if ($existing !== false) {
			$q = $this->db->getQueryBuilder();
			$q->update('recall_shares')->set('role', $q->createNamedParameter($role))
				->where($q->expr()->eq('id', $q->createNamedParameter((int)$existing, IQueryBuilder::PARAM_INT)));
			$q->executeStatement();
			return (int)$existing;
		}
		$q = $this->db->getQueryBuilder();
		$q->insert('recall_shares')
			->setValue('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT))
			->setValue('kind', $q->createNamedParameter($kind))
			->setValue('target', $q->createNamedParameter($target))
			->setValue('role', $q->createNamedParameter($role))
			->setValue('created_by', $q->createNamedParameter($by))
			->setValue('created_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT));
		$q->executeStatement();
		return (int)$q->getLastInsertId();
	}

	public function deleteShare(int $id): void {
		$q = $this->db->getQueryBuilder();
		$q->delete('recall_shares')->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
	}

	public function share(int $id): ?array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_shares')
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$r = $q->executeQuery()->fetch();
		return $r === false ? null : $r;
	}

	/** @param string[] $groups */
	public function sharedDeckIds(string $uid, array $groups): array {
		$q = $this->db->getQueryBuilder();
		$expr = $q->expr()->orX($q->expr()->andX(
			$q->expr()->eq('kind', $q->createNamedParameter('user')),
			$q->expr()->eq('target', $q->createNamedParameter($uid))
		));
		if ($groups !== []) {
			$expr->add($q->expr()->andX(
				$q->expr()->eq('kind', $q->createNamedParameter('group')),
				$q->expr()->in('target', $q->createNamedParameter($groups, IQueryBuilder::PARAM_STR_ARRAY))
			));
		}
		$q->select('deck_id')->from('recall_shares')->where($expr);
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[] = (int)$r['deck_id'];
		}
		$res->closeCursor();
		return array_values(array_unique($out));
	}

	/** @param string[] $groups */
	public function roleForDeck(int $deckId, string $uid, array $groups): string {
		$best = 'none';
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_shares')
			->where($q->expr()->eq('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT)));
		$res = $q->executeQuery();
		while ($r = $res->fetch()) {
			$kind = (string)$r['kind'];
			$target = (string)$r['target'];
			$match = ($kind === 'user' && $target === $uid) || ($kind === 'group' && in_array($target, $groups, true));
			if (!$match) {
				continue;
			}
			$role = (string)$r['role'];
			if ($role === 'edit') {
				$best = 'edit';
			} elseif ($best === 'none') {
				$best = 'learn';
			}
		}
		$res->closeCursor();
		return $best;
	}

	/* ------------------------------------------------------------------ imports */

	public function createImport(string $uid, ?int $deckId, string $kind, string $filename): int {
		$q = $this->db->getQueryBuilder();
		$q->insert('recall_imports')
			->setValue('uid', $q->createNamedParameter($uid))
			->setValue('deck_id', $q->createNamedParameter($deckId, IQueryBuilder::PARAM_INT))
			->setValue('kind', $q->createNamedParameter($kind))
			->setValue('filename', $q->createNamedParameter(mb_substr($filename, 0, 255)))
			->setValue('status', $q->createNamedParameter('running'))
			->setValue('created_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT));
		$q->executeStatement();
		return (int)$q->getLastInsertId();
	}

	public function finishImport(int $id, string $status, int $total, int $imported, int $skipped, string $message = ''): void {
		$q = $this->db->getQueryBuilder();
		$q->update('recall_imports')
			->set('status', $q->createNamedParameter($status))
			->set('total', $q->createNamedParameter($total, IQueryBuilder::PARAM_INT))
			->set('imported', $q->createNamedParameter($imported, IQueryBuilder::PARAM_INT))
			->set('skipped', $q->createNamedParameter($skipped, IQueryBuilder::PARAM_INT))
			->set('message', $q->createNamedParameter(mb_substr($message, 0, 4000)))
			->set('finished_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT))
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$q->executeStatement();
	}

	public function import(int $id, string $uid): ?array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_imports')
			->where($q->expr()->eq('id', $q->createNamedParameter($id, IQueryBuilder::PARAM_INT)))
			->andWhere($q->expr()->eq('uid', $q->createNamedParameter($uid)));
		$r = $q->executeQuery()->fetch();
		return $r === false ? null : $r;
	}

	/** Aggregated review counters per card of a deck, used by the printable quiz. */
	public function weakCards(int $deckId, int $fromTs, int $limit = 50): array {
		$stats = $this->cardStats($deckId, $fromTs);
		$cards = [];
		foreach ($this->cards($deckId) as $c) {
			$cards[(int)$c['id']] = $c;
		}
		$rows = [];
		foreach ($stats as $cardId => $s) {
			if (!isset($cards[$cardId]) || $s['reviews'] === 0) {
				continue;
			}
			$rows[] = [
				'card' => $cards[$cardId],
				'reviews' => (int)$s['reviews'],
				'again' => (int)$s['again'],
				'rate' => $s['again'] / max(1, $s['reviews']),
			];
		}
		usort($rows, static fn (array $a, array $b): int => ($b['rate'] <=> $a['rate']) ?: ($b['reviews'] <=> $a['reviews']));
		return array_slice($rows, 0, $limit);
	}

	/** @return array[] owned decks with their cards, for the personal data export */
	public function exportDecks(string $uid): array {
		$out = [];
		foreach ($this->ownedDecks($uid) as $deck) {
			$id = (int)$deck['id'];
			$out[] = [
				'title' => (string)$deck['title'],
				'description' => (string)($deck['description'] ?? ''),
				'lang' => (string)$deck['lang'],
				'topic' => (string)($deck['topic'] ?? ''),
				'createdAt' => gmdate('c', (int)$deck['created_at']),
				'cards' => array_map(static fn (array $c): array => [
					'front' => (string)$c['front'],
					'back' => (string)$c['back'],
					'tags' => array_values(array_filter(explode(',', (string)($c['tags'] ?? '')))),
				], $this->cards($id, '', 100000)),
			];
		}
		return $out;
	}

	public function exportReviews(string $uid): array {
		$q = $this->db->getQueryBuilder();
		$q->select('card_id', 'deck_id', 'rating', 'elapsed_ms', 'reviewed_at')
			->from('recall_reviews')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)))
			->orderBy('reviewed_at', 'ASC');
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[] = [
				'cardId' => (int)$r['card_id'],
				'deckId' => (int)$r['deck_id'],
				'rating' => (int)$r['rating'],
				'elapsedMs' => (int)$r['elapsed_ms'],
				'reviewedAt' => gmdate('c', (int)$r['reviewed_at']),
			];
		}
		$res->closeCursor();
		return $out;
	}

	public function exportStates(string $uid): array {
		$q = $this->db->getQueryBuilder();
		$q->select('*')->from('recall_states')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)));
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$out[] = [
				'cardId' => (int)$r['card_id'],
				'stability' => (float)$r['stability'],
				'difficulty' => (float)$r['difficulty'],
				'reps' => (int)$r['reps'],
				'lapses' => (int)$r['lapses'],
				'phase' => (int)$r['phase'],
				'dueAt' => gmdate('c', (int)$r['due_at']),
				'lastReview' => (int)($r['last_review'] ?? 0) > 0 ? gmdate('c', (int)$r['last_review']) : null,
			];
		}
		$res->closeCursor();
		return $out;
	}

	/* ------------------------------------------------------------------ settings */

	public function settings(string $uid): array {
		$q = $this->db->getQueryBuilder();
		$q->select('data')->from('recall_settings')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)));
		$raw = $q->executeQuery()->fetchOne();
		$data = is_string($raw) && $raw !== '' ? json_decode($raw, true) : [];
		return is_array($data) ? $data : [];
	}

	public function saveSettings(string $uid, array $data): void {
		$json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '{}';
		$q = $this->db->getQueryBuilder();
		$q->select('uid')->from('recall_settings')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)));
		if ($q->executeQuery()->fetchOne() !== false) {
			$q = $this->db->getQueryBuilder();
			$q->update('recall_settings')->set('data', $q->createNamedParameter($json))
				->set('updated_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT))
				->where($q->expr()->eq('uid', $q->createNamedParameter($uid)));
			$q->executeStatement();
			return;
		}
		$q = $this->db->getQueryBuilder();
		$q->insert('recall_settings')
			->setValue('uid', $q->createNamedParameter($uid))
			->setValue('data', $q->createNamedParameter($json))
			->setValue('updated_at', $q->createNamedParameter(time(), IQueryBuilder::PARAM_INT));
		$q->executeStatement();
	}

	/** @return array<string,array> settings of every user, keyed by uid */
	public function allSettings(): array {
		$q = $this->db->getQueryBuilder();
		$q->select('uid', 'data')->from('recall_settings');
		$res = $q->executeQuery();
		$out = [];
		while ($r = $res->fetch()) {
			$data = json_decode((string)($r['data'] ?? ''), true);
			$out[(string)$r['uid']] = is_array($data) ? $data : [];
		}
		$res->closeCursor();
		return $out;
	}

	/** @return array<string,int> */
	public function totals(): array {
		$out = [];
		foreach (['recall_decks' => 'decks', 'recall_cards' => 'cards', 'recall_reviews' => 'reviews', 'recall_states' => 'states'] as $table => $label) {
			$q = $this->db->getQueryBuilder();
			$q->select($q->func()->count('id', 'n'))->from($table);
			$out[$label] = (int)$q->executeQuery()->fetchOne();
		}
		return $out;
	}

	/** Final deletion of decks that were soft-deleted before $cutoff: cards, shares, states, reviews, class link. @return int decks removed */
	public function purgeDeletedDecks(int $cutoff): int {
		$q = $this->db->getQueryBuilder();
		$q->select('id')->from('recall_decks')
			->where($q->expr()->isNotNull('deleted_at'))
			->andWhere($q->expr()->lt('deleted_at', $q->createNamedParameter($cutoff, IQueryBuilder::PARAM_INT)));
		$res = $q->executeQuery();
		$ids = [];
		while ($row = $res->fetch()) {
			$ids[] = (int)$row['id'];
		}
		$res->closeCursor();
		foreach (array_chunk($ids, 200) as $chunk) {
			$cardIds = [];
			$c = $this->db->getQueryBuilder();
			$c->select('id')->from('recall_cards')->where($c->expr()->in('deck_id', $c->createNamedParameter($chunk, IQueryBuilder::PARAM_INT_ARRAY)));
			$r = $c->executeQuery();
			while ($row = $r->fetch()) {
				$cardIds[] = (int)$row['id'];
			}
			$r->closeCursor();
			foreach (array_chunk($cardIds, 500) as $cc) {
				$d = $this->db->getQueryBuilder();
				$d->delete('recall_states')->where($d->expr()->in('card_id', $d->createNamedParameter($cc, IQueryBuilder::PARAM_INT_ARRAY)));
				$d->executeStatement();
			}
			foreach (['recall_reviews' => 'deck_id', 'recall_cards' => 'deck_id', 'recall_shares' => 'deck_id', 'recall_decks' => 'id'] as $table => $col) {
				$d = $this->db->getQueryBuilder();
				$d->delete($table)->where($d->expr()->in($col, $d->createNamedParameter($chunk, IQueryBuilder::PARAM_INT_ARRAY)));
				$d->executeStatement();
			}
		}
		return count($ids);
	}

	/** Removes everything belonging to a user (GDPR erasure). */
	public function purgeUser(string $uid): void {
		/* Decks owned by the user, with their cards and shares. */
		$q = $this->db->getQueryBuilder();
		$q->select('id')->from('recall_decks')
			->where($q->expr()->eq('uid', $q->createNamedParameter($uid)));
		$res = $q->executeQuery();
		$deckIds = [];
		while ($row = $res->fetch()) {
			$deckIds[] = (int)$row['id'];
		}
		$res->closeCursor();

		foreach (array_chunk($deckIds, 500) as $chunk) {
			$delCards = $this->db->getQueryBuilder();
			$delCards->delete('recall_cards')
				->where($delCards->expr()->in('deck_id', $delCards->createNamedParameter($chunk, IQueryBuilder::PARAM_INT_ARRAY)));
			$delCards->executeStatement();

			$delShares = $this->db->getQueryBuilder();
			$delShares->delete('recall_shares')
				->where($delShares->expr()->in('deck_id', $delShares->createNamedParameter($chunk, IQueryBuilder::PARAM_INT_ARRAY)));
			$delShares->executeStatement();
		}

		/* Shares that point at this user, and Live-Quiz traces (sessions hosted, nicknames, answers). */
		$q = $this->db->getQueryBuilder();
		$q->delete('recall_shares')
			->where($q->expr()->eq('kind', $q->createNamedParameter('user')))
			->andWhere($q->expr()->eq('target', $q->createNamedParameter($uid)));
		$q->executeStatement();
		foreach (['recall_live_answers', 'recall_live_players'] as $t) {
			$q = $this->db->getQueryBuilder();
			$q->delete($t)->where($q->expr()->eq('uid', $q->createNamedParameter($uid)));
			$q->executeStatement();
		}
		$q = $this->db->getQueryBuilder();
		$q->select('id')->from('recall_live')->where($q->expr()->eq('uid', $q->createNamedParameter($uid)));
		$res = $q->executeQuery();
		$liveIds = [];
		while ($row = $res->fetch()) {
			$liveIds[] = (int)$row['id'];
		}
		$res->closeCursor();
		foreach (array_chunk($liveIds, 200) as $chunk) {
			foreach (['recall_live_answers', 'recall_live_players', 'recall_live'] as $t) {
				$d = $this->db->getQueryBuilder();
				$d->delete($t)->where($d->expr()->in($t === 'recall_live' ? 'id' : 'live_id', $d->createNamedParameter($chunk, IQueryBuilder::PARAM_INT_ARRAY)));
				$d->executeStatement();
			}
		}

		foreach (['recall_states', 'recall_reviews', 'recall_settings', 'recall_daily', 'recall_imports', 'recall_classes'] as $t) {
			$q = $this->db->getQueryBuilder();
			$q->delete($t)->where($q->expr()->eq('uid', $q->createNamedParameter($uid)));
			$q->executeStatement();
		}

		$q = $this->db->getQueryBuilder();
		$q->delete('recall_decks')->where($q->expr()->eq('uid', $q->createNamedParameter($uid)));
		$q->executeStatement();
	}
}
