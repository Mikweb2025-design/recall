<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Settings;

use OCP\App\IAppManager;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\Settings\ISettings;

class Admin implements ISettings {
	public function __construct(
		private IAppManager $appManager,
		private \OCP\IL10N $l10n,
		private \OCP\IURLGenerator $url,
	) {
	}

	public function getForm(): TemplateResponse {
		return new TemplateResponse('recall', 'settings/admin', [
			'recallVersion' => $this->appManager->getAppVersion('recall'),
			'adminUrl' => $this->url->linkToRoute('recall.page.index') . '#/admin',
		], '');
	}

	public function getSection(): string {
		return 'recall';
	}

	public function getPriority(): int {
		return 10;
	}
}
