<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Controller;

use OCA\Recall\AppInfo\Application;
use OCA\Recall\Service\Quiz;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

class QuizController extends Controller {
	use ApiTrait;

	public function __construct(IRequest $request, private Quiz $quiz, private \OCA\Recall\Service\Roles $roles) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function build(int $id): JSONResponse {
		return $this->respond(function () use ($id): array {
			$this->roles->require('printQuiz');
			return $this->quiz->build($id, $this->request->getParams());
		});
	}

	/** Printable sheet. Opened in a new tab by the frontend. */
	#[NoAdminRequired]
	#[NoCSRFRequired]
	public function print(int $id): DataDisplayResponse|JSONResponse {
		try {
			$this->roles->require('printQuiz');
			$options = $this->request->getParams();
			$options['answers'] = !isset($options['answers']) || $options['answers'] === '1' || $options['answers'] === 'true';
			$quiz = $this->quiz->build($id, $options);
			$response = new DataDisplayResponse($quiz['html'], 200);
			$response->addHeader('Content-Type', 'text/html; charset=utf-8');
			/* Deck text is escaped, and this CSP forbids scripts anyway: a printed sheet needs only inline styles. */
			$response->addHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'");
			$response->addHeader('X-Content-Type-Options', 'nosniff');
			$response->addHeader('Content-Disposition', 'inline; filename="recall-quiz-' . $id . '.html"');
			return $response;
		} catch (\RuntimeException $e) {
			return new JSONResponse(['error' => $e->getMessage()], 403);
		}
	}
}
