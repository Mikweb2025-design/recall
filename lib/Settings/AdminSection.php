<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Settings;

use OCP\Settings\IIconSection;

class AdminSection implements IIconSection {
	public function __construct(private \OCP\IL10N $l10n, private \OCP\IURLGenerator $url) {
	}

	public function getID(): string {
		return 'recall';
	}

	public function getName(): string {
		return 'Recall';
	}

	public function getPriority(): int {
		return 75;
	}

	public function getIcon(): string {
		return $this->url->imagePath('recall', 'app.svg');
	}
}
