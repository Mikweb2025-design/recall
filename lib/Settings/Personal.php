<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Settings;

use OCP\AppFramework\Http\TemplateResponse;
use OCP\Settings\ISettings;

class Personal implements ISettings {
	public function __construct(private \OCP\IL10N $l10n) {
	}

	public function getForm(): TemplateResponse {
		return new TemplateResponse('recall', 'settings/personal', [], '');
	}

	public function getSection(): string {
		return 'personal';
	}

	public function getPriority(): int {
		return 50;
	}
}
