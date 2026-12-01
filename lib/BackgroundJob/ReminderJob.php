<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\BackgroundJob;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Db\Store;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\BackgroundJob\TimedJob;
use OCP\IGroupManager;
use OCP\IUserManager;
use OCP\Notification\IManager as INotificationManager;

/**
 * Sends one notification per day to users who asked for it and have cards due.
 * Runs hourly and only fires in the hour the user chose.
 */
class ReminderJob extends TimedJob {
	public function __construct(
		ITimeFactory $time,
		private Store $store,
		private IUserManager $users,
		private IGroupManager $groups,
		private INotificationManager $notifications,
		private \OCP\IConfig $config,
	) {
		parent::__construct($time);
		$this->setInterval(3600);
		$this->setTimeSensitivity(self::TIME_INSENSITIVE);
	}

	protected function run($argument): void {
		$now = $this->time->getTime();
		$today = strtotime('today 00:00:00');
		foreach ($this->store->allSettings() as $uid => $settings) {
			if (($settings['reminder'] ?? true) !== true) {
				continue;
			}
			$at = (string)($settings['reminderTime'] ?? '16:00');
			$tz = (string)($this->config->getUserValue($uid, 'core', 'timezone', '') ?: date_default_timezone_get());
			try {
				$hour = (int)(new \DateTimeImmutable('now', new \DateTimeZone($tz)))->format('G');
			} catch (\Throwable $e) {
				$hour = (int)gmdate('G');
			}
			if ((int)substr($at, 0, 2) !== $hour) {
				continue;
			}
			if ($this->store->reviewsSince($uid, $today) > 0) {
				continue;
			}
			$due = 0;
			$user = $this->users->get($uid);
			if ($user === null) {
				continue;
			}
			$groupIds = $this->groups->getUserGroupIds($user);
			$ids = [];
			foreach ($this->store->ownedDecks($uid) as $d) {
				$ids[] = (int)$d['id'];
			}
			foreach ($this->store->sharedDeckIds($uid, $groupIds) as $id) {
				$ids[] = $id;
			}
			foreach (array_unique($ids) as $id) {
				$counts = $this->store->todayCounts($uid, $id, $today, $now);
				$due += $counts['due'] + min(20, $counts['new']);
			}
			if ($due <= 0) {
				continue;
			}
			$notification = $this->notifications->createNotification();
			$notification->setApp(Application::APP_ID)
				->setUser($uid)
				->setDateTime(new \DateTime())
				->setObject('deck', (string)$ids[0])
				->setSubject('review', ['cards' => $due]);
			try {
				$this->notifications->notify($notification);
			} catch (\Throwable) {
				// a user without a valid session or a disabled notifier must not stop the job
			}
		}
	}
}
