<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\BackgroundJob;

use OCA\Recall\Db\LiveStore;
use OCA\Recall\Db\Store;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\BackgroundJob\TimedJob;

/** Daily housekeeping: decks deleted more than 30 days ago are removed for good, stale Live-Quiz sessions too. */
class CleanupJob extends TimedJob {
	public const KEEP_DELETED_DAYS = 30;

	public function __construct(ITimeFactory $time, private Store $store, private LiveStore $live) {
		parent::__construct($time);
		$this->setInterval(86400);
		$this->setTimeSensitivity(self::TIME_INSENSITIVE);
	}

	protected function run($argument): void {
		$now = $this->time->getTime();
		$this->store->purgeDeletedDecks($now - self::KEEP_DELETED_DAYS * 86400);
		$this->live->deleteOlderThan($now - 6 * 3600);
	}
}
