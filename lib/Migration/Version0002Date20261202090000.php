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

/** School metadata on decks and classes (Klassen) for teachers. */
class Version0002Date20261202090000 extends SimpleMigrationStep {
	public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
		/** @var ISchemaWrapper $schema */
		$schema = $schemaClosure();
		$changed = false;

		if ($schema->hasTable('recall_decks')) {
			$t = $schema->getTable('recall_decks');
			if (!$t->hasColumn('school_type')) {
				$t->addColumn('school_type', Types::STRING, ['length' => 24, 'notnull' => false]);
				$t->addColumn('grade', Types::STRING, ['length' => 4, 'notnull' => false]);
				$t->addColumn('subject', Types::STRING, ['length' => 32, 'notnull' => false]);
				$t->addColumn('class_id', Types::BIGINT, ['notnull' => false]);
				$t->addIndex(['class_id'], 'recall_decks_class');
				$changed = true;
			}
		}

		if (!$schema->hasTable('recall_classes')) {
			$t = $schema->createTable('recall_classes');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true]);
			$t->addColumn('uid', Types::STRING, ['length' => 64, 'notnull' => true]);
			$t->addColumn('name', Types::STRING, ['length' => 80, 'notnull' => true]);
			$t->addColumn('school_type', Types::STRING, ['length' => 24, 'notnull' => false]);
			$t->addColumn('grade', Types::STRING, ['length' => 4, 'notnull' => false]);
			$t->addColumn('subject', Types::STRING, ['length' => 32, 'notnull' => false]);
			$t->addColumn('group_id', Types::STRING, ['length' => 64, 'notnull' => false]);
			$t->addColumn('exam_at', Types::STRING, ['length' => 10, 'notnull' => false]);
			$t->addColumn('settings', Types::TEXT, ['notnull' => false]);
			$t->addColumn('topics', Types::TEXT, ['notnull' => false]);
			$t->addColumn('created_at', Types::INTEGER, ['notnull' => true]);
			$t->addColumn('updated_at', Types::INTEGER, ['notnull' => true]);
			$t->addColumn('deleted_at', Types::INTEGER, ['notnull' => false]);
			$t->setPrimaryKey(['id']);
			$t->addIndex(['uid', 'deleted_at'], 'recall_classes_uid');
			$changed = true;
		}

		return $changed ? $schema : null;
	}
}
