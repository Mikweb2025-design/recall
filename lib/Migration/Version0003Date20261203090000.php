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

/** Live-Quiz sessions (ephemeral, cleaned up after 6 hours). */
class Version0003Date20261203090000 extends SimpleMigrationStep {
	public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
		/** @var ISchemaWrapper $schema */
		$schema = $schemaClosure();
		$changed = false;

		if (!$schema->hasTable('recall_live')) {
			$t = $schema->createTable('recall_live');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true]);
			$t->addColumn('class_id', Types::BIGINT, ['notnull' => false]);
			$t->addColumn('deck_id', Types::BIGINT, ['notnull' => true]);
			$t->addColumn('uid', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('code', Types::STRING, ['length' => 6, 'notnull' => true]);
			$t->addColumn('state', Types::STRING, ['length' => 12, 'notnull' => true, 'default' => 'lobby']);
			$t->addColumn('q_index', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('q_started_at', Types::BIGINT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('q_seconds', Types::SMALLINT, ['notnull' => true, 'default' => 20]);
			$t->addColumn('questions', Types::TEXT, ['notnull' => false]);
			$t->addColumn('settings', Types::TEXT, ['notnull' => false]);
			$t->addColumn('created_at', Types::INTEGER, ['notnull' => true]);
			$t->addColumn('updated_at', Types::INTEGER, ['notnull' => true]);
			$t->setPrimaryKey(['id']);
			$t->addUniqueIndex(['code'], 'recall_live_code');
			$t->addIndex(['updated_at'], 'recall_live_upd');
			$changed = true;
		}

		if (!$schema->hasTable('recall_live_players')) {
			$t = $schema->createTable('recall_live_players');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true]);
			$t->addColumn('live_id', Types::BIGINT, ['notnull' => true]);
			$t->addColumn('uid', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('nick', Types::STRING, ['length' => 40, 'notnull' => true]);
			$t->addColumn('score', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('streak', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('joined_at', Types::INTEGER, ['notnull' => true]);
			$t->setPrimaryKey(['id']);
			$t->addUniqueIndex(['live_id', 'uid'], 'recall_livep_uniq');
			$changed = true;
		}

		if (!$schema->hasTable('recall_live_answers')) {
			$t = $schema->createTable('recall_live_answers');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true]);
			$t->addColumn('live_id', Types::BIGINT, ['notnull' => true]);
			$t->addColumn('uid', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('q_index', Types::INTEGER, ['notnull' => true]);
			$t->addColumn('choice', Types::SMALLINT, ['notnull' => true]);
			$t->addColumn('ms', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('correct', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('points', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->setPrimaryKey(['id']);
			$t->addUniqueIndex(['live_id', 'uid', 'q_index'], 'recall_livea_uniq');
			$changed = true;
		}

		return $changed ? $schema : null;
	}
}
