<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCP\AppFramework\Http;
use OCP\AppFramework\Http\JSONResponse;

/** Maps service exceptions to HTTP responses without leaking internals. */
trait ApiTrait {
	protected function respond(callable $fn, int $status = Http::STATUS_OK): JSONResponse {
		try {
			$data = $fn();
			if ($data instanceof JSONResponse) {
				return $data;
			}
			return new JSONResponse($data ?? ['ok' => true], $status);
		} catch (\RuntimeException $e) {
			$code = match ($e->getMessage()) {
				'forbidden', 'forbidden_role' => Http::STATUS_FORBIDDEN,
				'not_found' => Http::STATUS_NOT_FOUND,
				'already_answered', 'already_started' => Http::STATUS_CONFLICT,
				'rate_limited' => Http::STATUS_TOO_MANY_REQUESTS,
				'empty_card', 'invalid_share', 'duplicate_card' => Http::STATUS_BAD_REQUEST,
				default => Http::STATUS_BAD_REQUEST,
			};
			return new JSONResponse(['error' => $e->getMessage()], $code);
		} catch (\Throwable $e) {
			\OCP\Server::get(\Psr\Log\LoggerInterface::class)->error('Recall: ' . $e->getMessage(), ['exception' => $e]);
			return new JSONResponse(['error' => 'internal'], Http::STATUS_INTERNAL_SERVER_ERROR);
		}
	}

	protected function body(array $params, string $key, mixed $default = null): mixed {
		return $params[$key] ?? $default;
	}
}
