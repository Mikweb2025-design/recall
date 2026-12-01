<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Notification;

use OCA\Recall\AppInfo\Application;
use OCP\IURLGenerator;
use OCP\IL10N;
use OCP\Notification\INotification;
use OCP\Notification\INotifier;
use OCP\Notification\UnknownNotificationException;

class Notifier implements INotifier {
	public function __construct(
		private IL10N $l10n,
		private IURLGenerator $url,
	) {
	}

	public function getID(): string {
		return Application::APP_ID;
	}

	public function getName(): string {
		return 'Recall';
	}

	public function prepare(INotification $notification, string $languageCode): INotification {
		if ($notification->getApp() !== Application::APP_ID) {
			throw new UnknownNotificationException();
		}
		$notification->setIcon($this->url->getAbsoluteURL($this->url->imagePath(Application::APP_ID, 'app.svg')));
		switch ($notification->getSubject()) {
			case 'review':
				$n = (int)($notification->getSubjectParameters()['cards'] ?? 0);
				$notification->setParsedSubject($this->l10n->t('%n cards are waiting for you', ['%n' => $n]))
					->setParsedMessage($this->l10n->t('A few minutes today save hours before the exam.'))
					->setLink($this->url->linkToRouteAbsolute('recall.page.index'));
				return $notification;
			case 'inactive':
				$days = (int)($notification->getSubjectParameters()['days'] ?? 3);
				$notification->setParsedSubject($this->l10n->t('Your deck has been waiting for %n days', ['%n' => $days]))
					->setParsedMessage($this->l10n->t('Five minutes are enough to keep the streak.'))
					->setLink($this->url->linkToRouteAbsolute('recall.page.index'));
				return $notification;
			default:
				throw new UnknownNotificationException();
		}
	}
}
