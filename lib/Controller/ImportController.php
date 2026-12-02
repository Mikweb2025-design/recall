<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Service\Imports;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

class ImportController extends Controller {
	use ApiTrait;

	public function __construct(IRequest $request, private Imports $imports, private \OCA\Recall\Service\Roles $roles) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function csv(?int $deckId = null): JSONResponse {
		return $this->respond(function () use ($deckId): array {
			$this->roles->require('import');
			$params = $this->request->getParams();
			$mapping = $this->imports->parseMapping($params['mapping'] ?? null);
			return $this->imports->csv(
				$deckId,
				$this->upload(),
				$mapping,
				(string)($params['separator'] ?? ''),
				(string)($params['title'] ?? ''),
				(string)($params['lang'] ?? 'de')
			);
		});
	}

	#[NoAdminRequired]
	public function anki(?int $deckId = null): JSONResponse {
		return $this->respond(function () use ($deckId): array {
			$this->roles->require('import');
			$params = $this->request->getParams();
			return $this->imports->anki(
				$deckId,
				$this->upload(),
				(string)($params['title'] ?? ''),
				(string)($params['lang'] ?? 'de')
			);
		});
	}

	#[NoAdminRequired]
	public function status(int $id): JSONResponse {
		return $this->respond(fn (): array => $this->imports->status($id));
	}

	/** @return array{name?:string,tmp_name?:string,error?:int,size?:int} */
	private function upload(): array {
		$file = $this->request->getUploadedFile('file');
		if (!is_array($file)) {
			throw new \RuntimeException('upload_missing');
		}
		return $file;
	}
}
