<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

return [
	'routes' => [
		['name' => 'page#index', 'url' => '/', 'verb' => 'GET'],
		['name' => 'page#asset', 'url' => '/asset/{file}', 'verb' => 'GET',
			'requirements' => ['file' => 'manifest\.webmanifest|sw\.js|icon-(180|192|512)\.png']],

		['name' => 'deck#list', 'url' => '/api/decks', 'verb' => 'GET'],
		['name' => 'deck#create', 'url' => '/api/decks', 'verb' => 'POST'],
		['name' => 'deck#get', 'url' => '/api/decks/{id}', 'verb' => 'GET', 'requirements' => ['id' => '\d+']],
		['name' => 'deck#update', 'url' => '/api/decks/{id}', 'verb' => 'PUT', 'requirements' => ['id' => '\d+']],
		['name' => 'deck#delete', 'url' => '/api/decks/{id}', 'verb' => 'DELETE', 'requirements' => ['id' => '\d+']],
		['name' => 'deck#restore', 'url' => '/api/decks/{id}/restore', 'verb' => 'POST', 'requirements' => ['id' => '\d+']],

		['name' => 'card#list', 'url' => '/api/decks/{id}/cards', 'verb' => 'GET', 'requirements' => ['id' => '\d+']],
		['name' => 'card#create', 'url' => '/api/decks/{id}/cards', 'verb' => 'POST', 'requirements' => ['id' => '\d+']],
		['name' => 'card#update', 'url' => '/api/cards/{cardId}', 'verb' => 'PUT', 'requirements' => ['cardId' => '\d+']],
		['name' => 'card#delete', 'url' => '/api/cards/{cardId}', 'verb' => 'DELETE', 'requirements' => ['cardId' => '\d+']],
		['name' => 'card#suspend', 'url' => '/api/cards/{cardId}/suspend', 'verb' => 'POST', 'requirements' => ['cardId' => '\d+']],

		['name' => 'share#list', 'url' => '/api/decks/{id}/shares', 'verb' => 'GET', 'requirements' => ['id' => '\d+']],
		['name' => 'share#create', 'url' => '/api/decks/{id}/shares', 'verb' => 'POST', 'requirements' => ['id' => '\d+']],
		['name' => 'share#delete', 'url' => '/api/shares/{shareId}', 'verb' => 'DELETE', 'requirements' => ['shareId' => '\d+']],
		['name' => 'share#search', 'url' => '/api/share-targets', 'verb' => 'GET'],

		['name' => 'review#next', 'url' => '/api/review/next', 'verb' => 'GET'],
		['name' => 'review#answer', 'url' => '/api/review', 'verb' => 'POST'],
		['name' => 'review#summary', 'url' => '/api/review/summary', 'verb' => 'GET'],

		['name' => 'stats#me', 'url' => '/api/stats', 'verb' => 'GET'],
		['name' => 'exam#run', 'url' => '/api/exam', 'verb' => 'GET'],
		['name' => 'doctor#run', 'url' => '/api/doctor', 'verb' => 'GET'],
		['name' => 'garden#run', 'url' => '/api/garden', 'verb' => 'GET'],
		['name' => 'clock#run', 'url' => '/api/clock', 'verb' => 'GET'],
		['name' => 'lens#run', 'url' => '/api/lens', 'verb' => 'POST'],
		['name' => 'blank#run', 'url' => '/api/blank', 'verb' => 'GET'],
		['name' => 'twins#run', 'url' => '/api/twins', 'verb' => 'GET'],
		['name' => 'stats#deck', 'url' => '/api/decks/{id}/stats', 'verb' => 'GET', 'requirements' => ['id' => '\d+']],
		['name' => 'stats#classCsv', 'url' => '/api/decks/{id}/class.csv', 'verb' => 'GET', 'requirements' => ['id' => '\d+']],

		['name' => 'import#csv', 'url' => '/api/import/csv', 'verb' => 'POST'],
		['name' => 'import#anki', 'url' => '/api/import/anki', 'verb' => 'POST'],
		['name' => 'import#status', 'url' => '/api/import/{id}', 'verb' => 'GET', 'requirements' => ['id' => '\d+']],

		['name' => 'quiz#build', 'url' => '/api/decks/{id}/quiz', 'verb' => 'POST', 'requirements' => ['id' => '\d+']],
		['name' => 'quiz#print', 'url' => '/api/decks/{id}/quiz.pdf', 'verb' => 'GET', 'requirements' => ['id' => '\d+']],

		['name' => 'class#list', 'url' => '/api/classes', 'verb' => 'GET'],
		['name' => 'class#create', 'url' => '/api/classes', 'verb' => 'POST'],
		['name' => 'class#get', 'url' => '/api/classes/{id}', 'verb' => 'GET', 'requirements' => ['id' => '\d+']],
		['name' => 'class#update', 'url' => '/api/classes/{id}', 'verb' => 'PUT', 'requirements' => ['id' => '\d+']],
		['name' => 'class#delete', 'url' => '/api/classes/{id}', 'verb' => 'DELETE', 'requirements' => ['id' => '\d+']],
		['name' => 'class#myClasses', 'url' => '/api/my-classes', 'verb' => 'GET'],
		['name' => 'class#board', 'url' => '/api/classes/{id}/board', 'verb' => 'GET', 'requirements' => ['id' => '\d+']],
		['name' => 'class#member', 'url' => '/api/classes/{id}/member', 'verb' => 'GET', 'requirements' => ['id' => '\d+']],
		['name' => 'class#assign', 'url' => '/api/classes/{id}/assign', 'verb' => 'POST', 'requirements' => ['id' => '\d+']],
		['name' => 'class#unassign', 'url' => '/api/classes/{id}/unassign', 'verb' => 'POST', 'requirements' => ['id' => '\d+']],

		['name' => 'admin#me', 'url' => '/api/me', 'verb' => 'GET'],
		['name' => 'admin#get', 'url' => '/api/admin/roles', 'verb' => 'GET'],
		['name' => 'admin#save', 'url' => '/api/admin/roles', 'verb' => 'POST'],
		['name' => 'admin#users', 'url' => '/api/admin/users', 'verb' => 'GET'],

		['name' => 'settings#get', 'url' => '/api/settings', 'verb' => 'GET'],
		['name' => 'settings#save', 'url' => '/api/settings', 'verb' => 'POST'],
		['name' => 'settings#export', 'url' => '/api/settings/export', 'verb' => 'GET'],
		['name' => 'settings#purge', 'url' => '/api/settings/purge', 'verb' => 'POST'],

		['name' => 'live#create', 'url' => '/api/live', 'verb' => 'POST'],
		['name' => 'live#get', 'url' => '/api/live/{code}', 'verb' => 'GET', 'requirements' => ['code' => '\d{6}']],
		['name' => 'live#join', 'url' => '/api/live/{code}/join', 'verb' => 'POST', 'requirements' => ['code' => '\d{6}']],
		['name' => 'live#answer', 'url' => '/api/live/{code}/answer', 'verb' => 'POST', 'requirements' => ['code' => '\d{6}']],
		['name' => 'live#next', 'url' => '/api/live/{code}/next', 'verb' => 'POST', 'requirements' => ['code' => '\d{6}']],
		['name' => 'live#end', 'url' => '/api/live/{code}/end', 'verb' => 'POST', 'requirements' => ['code' => '\d{6}']],
	],
];
