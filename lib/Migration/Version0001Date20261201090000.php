<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\DB\Types;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

class Version0001Date20261201090000 extends SimpleMigrationStep {
	public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
		/** @var ISchemaWrapper $schema */
		$schema = $schemaClosure();

		if (!$schema->hasTable('recall_decks')) {
			$t = $schema->createTable('recall_decks');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true]);
			$t->addColumn('uid', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('title', Types::STRING, ['length' => 200, 'notnull' => true]);
			$t->addColumn('description', Types::TEXT, ['notnull' => false]);
			$t->addColumn('lang', Types::STRING, ['length' => 5, 'notnull' => true, 'default' => 'de']);
			$t->addColumn('topic', Types::STRING, ['length' => 80, 'notnull' => false]);
			$t->addColumn('color', Types::STRING, ['length' => 7, 'notnull' => true, 'default' => '#0d9488']);
			$t->addColumn('daily_limit', Types::SMALLINT, ['notnull' => true, 'default' => 100]);
			$t->addColumn('created_at', Types::INTEGER, ['notnull' => true]);
			$t->addColumn('updated_at', Types::INTEGER, ['notnull' => true]);
			$t->addColumn('deleted_at', Types::INTEGER, ['notnull' => false]);
			$t->setPrimaryKey(['id']);
			$t->addIndex(['uid', 'deleted_at'], 'recall_decks_uid');
		}

		if (!$schema->hasTable('recall_cards')) {
			$t = $schema->createTable('recall_cards');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true]);
			$t->addColumn('deck_id', Types::BIGINT, ['notnull' => true]);
			$t->addColumn('front', Types::TEXT, ['notnull' => true]);
			$t->addColumn('back', Types::TEXT, ['notnull' => true]);
			$t->addColumn('tags', Types::STRING, ['length' => 255, 'notnull' => false]);
			$t->addColumn('source', Types::STRING, ['length' => 20, 'notnull' => true, 'default' => 'manual']);
			$t->addColumn('checksum', Types::STRING, ['length' => 40, 'notnull' => true]);
			$t->addColumn('position', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('created_at', Types::INTEGER, ['notnull' => true]);
			$t->addColumn('updated_at', Types::INTEGER, ['notnull' => true]);
			$t->setPrimaryKey(['id']);
			$t->addIndex(['deck_id'], 'recall_cards_deck');
			$t->addUniqueIndex(['deck_id', 'checksum'], 'recall_cards_uniq');
		}

		if (!$schema->hasTable('recall_states')) {
			$t = $schema->createTable('recall_states');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true]);
			$t->addColumn('uid', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('card_id', Types::BIGINT, ['notnull' => true]);
			$t->addColumn('stability', Types::FLOAT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('difficulty', Types::FLOAT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('reps', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('lapses', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('phase', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('due_at', Types::INTEGER, ['notnull' => true]);
			$t->addColumn('last_review', Types::INTEGER, ['notnull' => false]);
			$t->addColumn('suspended', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$t->setPrimaryKey(['id']);
			$t->addUniqueIndex(['uid', 'card_id'], 'recall_states_uniq');
			$t->addIndex(['uid', 'due_at', 'suspended'], 'recall_states_due');
		}

		if (!$schema->hasTable('recall_reviews')) {
			$t = $schema->createTable('recall_reviews');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true]);
			$t->addColumn('uid', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('card_id', Types::BIGINT, ['notnull' => true]);
			$t->addColumn('deck_id', Types::BIGINT, ['notnull' => true]);
			$t->addColumn('rating', Types::SMALLINT, ['notnull' => true]);
			$t->addColumn('elapsed_ms', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('prev_interval', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('next_interval', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('stability', Types::FLOAT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('difficulty', Types::FLOAT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('client_id', Types::STRING, ['length' => 36, ['notnull' => true]]);
			$t->addColumn('reviewed_at', Types::INTEGER, ['notnull' => true]);
			$t->setPrimaryKey(['id']);
			$t->addUniqueIndex(['client_id'], 'recall_reviews_client');
			$t->addIndex(['uid', 'reviewed_at'], 'recall_reviews_user');
			$t->addIndex(['card_id', 'reviewed_at'], 'recall_reviews_card');
			$t->addIndex(['deck_id', 'reviewed_at'], 'recall_reviews_deck');
		}

		if (!$schema->hasTable('recall_shares')) {
			$t = $schema->createTable('recall_shares');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true]);
			$t->addColumn('deck_id', Types::BIGINT, ['notnull' => true]);
			$t->addColumn('kind', Types::STRING, ['length' => 8, 'notnull' => true]);
			$t->addColumn('target', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('role', Types::STRING, ['length' => 8, 'notnull' => true, 'default' => 'learn']);
			$t->addColumn('created_by', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('created_at', Types::INTEGER, ['notnull' => true]);
			$t->setPrimaryKey(['id']);
			$t->addUniqueIndex(['deck_id', 'kind', 'target'], 'recall_shares_uniq');
			$t->addIndex(['kind', 'target'], 'recall_shares_target');
		}

		if (!$schema->hasTable('recall_daily')) {
			$t = $schema->createTable('recall_daily');
			$t->addColumn('uid', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('day', Types::STRING, ['length' => 10, 'notnull' => true]);
			$t->addColumn('reviews', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('correct', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('minutes', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('new_cards', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$t->setPrimaryKey(['uid', 'day']);
		}

		if (!$schema->hasTable('recall_settings')) {
			$t = $schema->createTable('recall_settings');
			$t->addColumn('uid', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('data', Types::TEXT, ['notnull' => false]);
			$t->addColumn('updated_at', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->setPrimaryKey(['uid']);
		}

		if (!$schema->hasTable('recall_imports')) {
			$t = $schema->createTable('recall_imports');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true]);
			$t->addColumn('uid', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('deck_id', Types::BIGINT, ['notnull' => false]);
			$t->addColumn('kind', Types::STRING, ['length' => 8, 'notnull' => true]);
			$t->addColumn('filename', Types::STRING, ['length' => 255, 'notnull' => true, 'default' => '']);
			$t->addColumn('status', Types::STRING, ['length' => 10, 'notnull' => true, 'default' => 'queued']);
			$t->addColumn('total', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('imported', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('skipped', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('message', Types::TEXT, ['notnull' => false]);
			$t->addColumn('created_at', Types::INTEGER, ['notnull' => true]);
			$t->addColumn('finished_at', Types::INTEGER, ['notnull' => false]);
			$t->setPrimaryKey(['id']);
			$t->addIndex(['uid', 'created_at'], 'recall_imports_uid');
		}

		return $schema;
	}
}
