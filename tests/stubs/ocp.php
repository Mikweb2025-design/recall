<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The few OCP interfaces the service layer type-hints, so the authorization rules can be tested
 * without a Nextcloud server. Only what the tests touch is declared.
 */

namespace OCP {
	interface IUser {
		public function getUID(): string;
	}
	interface IUserSession {
		public function getUser(): ?IUser;
	}
	interface IGroupManager {
		public function getUserGroupIds(IUser $user): array;
		public function isAdmin(string $uid): bool;
		public function groupExists(string $gid): bool;
	}
	interface IL10N {
	}
	interface IConfig {
		public function getAppValue(string $app, string $key, string $default = ''): string;
		public function setAppValue(string $app, string $key, string $value): void;
	}
}
