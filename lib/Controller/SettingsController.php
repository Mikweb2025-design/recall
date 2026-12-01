<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Db\Store;
use OCA\Recall\Service\Access;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\DataDownloadResponse;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

class SettingsController extends Controller {
	use ApiTrait;

	private const KEYS = ['newPerDay', 'dueRatio', 'dailyLimit', 'reminder', 'reminderTime', 'theme', 'notifications', 'cram', 'lang', 'mix', 'role', 'state', 'schoolType', 'grade', 'nick', 'world'];

	public function __construct(IRequest $request, private Store $store, private Access $access) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function get(): JSONResponse {
		return $this->respond(function (): array {
			$s = $this->store->settings($this->access->uid());
			return [
				'newPerDay' => (int)($s['newPerDay'] ?? 20),
				'dueRatio' => (float)($s['dueRatio'] ?? 0.6),
				'dailyLimit' => (int)($s['dailyLimit'] ?? 100),
				'reminder' => (bool)($s['reminder'] ?? true),
				'reminderTime' => (string)($s['reminderTime'] ?? '16:00'),
				'theme' => (string)($s['theme'] ?? 'system'),
				'notifications' => (bool)($s['notifications'] ?? true),
				'cram' => (bool)($s['cram'] ?? false),
				'lang' => (string)($s['lang'] ?? 'de'),
				'mix' => (string)($s['mix'] ?? 'mixed'),
				'role' => (string)($s['role'] ?? 'student'),
				'state' => (string)($s['state'] ?? ''),
				'schoolType' => (string)($s['schoolType'] ?? ''),
				'grade' => (string)($s['grade'] ?? ''),
				'nick' => (string)($s['nick'] ?? ''),
				'world' => (string)($s['world'] ?? 'auto'),
			];
		});
	}

	#[NoAdminRequired]
	public function save(): JSONResponse {
		return $this->respond(function (): array {
			$uid = $this->access->uid();
			$current = $this->store->settings($uid);
			$params = $this->request->getParams();
			foreach (self::KEYS as $key) {
				if (!array_key_exists($key, $params)) {
					continue;
				}
				$value = $params[$key];
				$current[$key] = match ($key) {
					'newPerDay' => max(0, min(200, (int)$value)),
					'dueRatio' => max(0.0, min(1.0, (float)$value)),
					'dailyLimit' => max(10, min(500, (int)$value)),
					'reminder', 'notifications', 'cram' => (bool)$value,
					'reminderTime' => preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string)$value) ? (string)$value : '16:00',
					'theme' => in_array($value, ['system', 'light', 'dark'], true) ? (string)$value : 'system',
					'lang' => in_array($value, ['de', 'en', 'it'], true) ? (string)$value : 'de',
					'mix' => in_array($value, ['mixed', 'due', 'new'], true) ? (string)$value : 'mixed',
					'role' => in_array($value, ['student', 'teacher'], true) ? (string)$value : 'student',
					'state' => in_array((string)$value, ['', 'bw', 'by', 'be', 'bb', 'hb', 'hh', 'he', 'mv', 'ni', 'nw', 'rp', 'sl', 'sn', 'st', 'sh', 'th'], true) ? (string)$value : '',
					'schoolType' => \OCA\Recall\Domain\Validator::schoolType($value),
					'grade' => \OCA\Recall\Domain\Validator::grade($value),
					'nick' => mb_substr(trim(preg_replace('/[^\p{L}\p{N} _.-]/u', '', (string)$value) ?? ''), 0, 20),
					'world' => in_array($value, ['auto', 'kids', 'teen', 'pro'], true) ? (string)$value : 'auto',
					default => $value,
				};
			}
			$this->store->saveSettings($uid, $current);
			return ['ok' => true, 'settings' => $current];
		});
	}

	/** GDPR portability: everything the app knows about the user, as JSON. */
	#[NoAdminRequired]
	public function export(): DataDownloadResponse|JSONResponse {
		try {
			$uid = $this->access->uid();
			$payload = [
				'app' => 'recall',
				'version' => '1.0',
				'exportedAt' => gmdate('c'),
				'user' => $uid,
				'settings' => $this->store->settings($uid),
				'decks' => $this->store->exportDecks($uid),
				'states' => $this->store->exportStates($uid),
				'reviews' => $this->store->exportReviews($uid),
			];
			$json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
			return new DataDownloadResponse((string)$json, 'recall-export-' . gmdate('Y-m-d') . '.json', 'application/json');
		} catch (\Throwable $e) {
			return new JSONResponse(['error' => $e->getMessage()], 400);
		}
	}

	/** GDPR erasure of reviews, states and settings. Owned decks are removed by the UI first. */
	#[NoAdminRequired]
	public function purge(): JSONResponse {
		return $this->respond(function (): array {
			$this->store->purgeUser($this->access->uid());
			return ['ok' => true];
		});
	}
}
