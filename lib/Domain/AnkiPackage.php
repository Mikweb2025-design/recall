<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Reads Anki `.apkg` packages without a PHP Anki library and without unpacking
 * them into a world-readable directory.
 *
 * Supported collection entries, in order: collection.anki21b (zstd compressed,
 * optionally behind a protobuf header), collection.anki21 (zstd), collection.anki2
 * (plain SQLite). zstd is invoked through the `zstd` binary; no PHP extension is
 * required. Every failure is a stable, translation-agnostic reason string.
 */
class AnkiPackage {
	public const MAX_BYTES = 209715200;      // 200 MB
	public const MAX_CARDS = 50000;
	public const MAX_MEDIA_BYTES = 2097152;  // 2 MB
	public const MAX_DB_BYTES = 536870912;   // 512 MB after decompression

	private const SQLITE_MAGIC = "SQLite format 3\x00";
	private const CANDIDATES = ['collection.anki21b', 'collection.anki21', 'collection.anki2'];

	/**
	 * @return array{format:string,notes:int,media:array<int,array{name:string,size:int}>}
	 */
	public function inspect(string $path): array {
		$ctx = $this->open($path);
		try {
			$db = $this->openDb($ctx['db']);
			try {
				$notes = $this->countTable($db, 'notes');
				$cards = $this->countTable($db, 'cards');
				if ($notes > self::MAX_CARDS || $cards > self::MAX_CARDS) {
					throw new AnkiPackageException('too_many_cards');
				}
				return [
					'format' => $ctx['format'],
					'notes' => $notes,
					'media' => $this->media($ctx['zip']),
				];
			} finally {
				$db->close();
			}
		} finally {
			$ctx['zip']->close();
			$this->cleanup($ctx['dir']);
		}
	}

	/**
	 * @return array<int,array{front:string,back:string,tags:string}>
	 */
	public function importNotes(string $path): array {
		$ctx = $this->open($path);
		try {
			$db = $this->openDb($ctx['db']);
			try {
				$notes = $this->countTable($db, 'notes');
				$cards = $this->countTable($db, 'cards');
				if ($notes > self::MAX_CARDS || $cards > self::MAX_CARDS) {
					throw new AnkiPackageException('too_many_cards');
				}
				$models = $this->models($db);
				$cardNotes = $this->noteIdsWithCards($db);
				$out = [];
				$seen = [];
				$result = $db->query('SELECT id, mid, flds, tags FROM notes ORDER BY id');
				while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
					$id = (int)$row['id'];
					if ($cardNotes !== [] && !isset($cardNotes[$id])) {
						continue;
					}
					$fields = explode("\x1f", (string)$row['flds']);
					$model = $models[(int)$row['mid']] ?? null;
					$card = $this->toCard($fields, $model);
					if ($card === null) {
						continue;
					}
					$checksum = Text::checksumFront($card['front']);
					if (isset($seen[$checksum])) {
						continue;
					}
					$seen[$checksum] = true;
					$card['tags'] = implode(',', Text::parseTags((string)$row['tags'], 20));
					$out[] = $card;
					if (count($out) >= self::MAX_CARDS) {
						break;
					}
				}
				return $out;
			} finally {
				$db->close();
			}
		} finally {
			$ctx['zip']->close();
			$this->cleanup($ctx['dir']);
		}
	}

	/**
	 * @param string[] $fields
	 * @param array{type:int,fields:string[]}|null $model
	 * @return array{front:string,back:string,tags:string}|null
	 */
	private function toCard(array $fields, ?array $model): ?array {
		$type = $model['type'] ?? 0;
		$first = (string)($fields[0] ?? '');
		$second = (string)($fields[1] ?? '');
		$isCloze = $type === 1
			|| stripos((string)($model['name'] ?? ''), 'cloze') !== false
			|| preg_match('/\{\{c\d+::/i', $first . $second) === 1;

		if ($isCloze) {
			if (preg_match('/\{\{c\d+::/i', $first) !== 1 && preg_match('/\{\{c\d+::/i', $second) === 1) {
				[$first, $second] = [$second, $first];
			}
			$frontRaw = preg_replace_callback(
				'/\{\{c\d+::(.*?)(?:::(.*?))?\}\}/s',
				static function (array $m): string {
					$hint = trim((string)($m[2] ?? ''));
					return $hint !== '' ? '[' . $hint . ']' : '[...]';
				},
				$first
			) ?? $first;
			$backRaw = preg_replace('/\{\{c\d+::(.*?)(?:::(.*?))?\}\}/s', '$1', $first) ?? $first;
			$extra = trim(Text::plain($second));
			$front = Text::safeHtml($frontRaw);
			$back = Text::safeHtml($backRaw);
			if ($extra !== '') {
				$back .= ($back === '' ? '' : '<br>') . Text::safeHtml($second);
			}
			if ($this->isBlank($front) || $this->isBlank($back)) {
				return null;
			}
			return ['front' => $front, 'back' => $back, 'tags' => ''];
		}

		$front = Text::safeHtml($first);
		$back = Text::safeHtml($second);
		if ($this->isBlank($front) || $this->isBlank($back)) {
			return null;
		}
		return ['front' => $front, 'back' => $back, 'tags' => ''];
	}

	private function isBlank(string $html): bool {
		return trim(html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8')) === '';
	}

	/** @return array<int,array{type:int,name:string,fields:string[]}> */
	private function models(\SQLite3 $db): array {
		$models = [];
		$tables = $this->tables($db);
		if (isset($tables['col'])) {
			$raw = @$db->querySingle('SELECT models FROM col LIMIT 1');
			if (is_string($raw) && $raw !== '') {
				$json = json_decode($raw, true);
				if (is_array($json)) {
					foreach ($json as $id => $m) {
						if (!is_array($m)) {
							continue;
						}
						$fields = [];
						$defs = $m['flds'] ?? [];
						if (is_array($defs)) {
							usort($defs, static fn (array $a, array $b): int => ((int)($a['ord'] ?? 0)) <=> ((int)($b['ord'] ?? 0)));
							foreach ($defs as $f) {
								$fields[] = (string)($f['name'] ?? '');
							}
						}
						$models[(int)$id] = [
							'type' => (int)($m['type'] ?? 0),
							'name' => (string)($m['name'] ?? ''),
							'fields' => $fields,
						];
					}
				}
			}
		}

		// Anki schema 18+ keeps note types in their own tables.
		if ($models === [] && isset($tables['notetypes'])) {
			$typeRows = [];
			$r = @$db->query('SELECT id, name FROM notetypes');
			if ($r !== false) {
				while ($row = $r->fetchArray(SQLITE3_ASSOC)) {
					$typeRows[(int)$row['id']] = [
						'type' => stripos((string)$row['name'], 'cloze') !== false ? 1 : 0,
						'name' => (string)$row['name'],
						'fields' => [],
					];
				}
			}
			if (isset($tables['fields'])) {
				$r = @$db->query('SELECT ntid, ord, name FROM fields ORDER BY ntid, ord');
				if ($r !== false) {
					while ($row = $r->fetchArray(SQLITE3_ASSOC)) {
						$ntid = (int)$row['ntid'];
						if (isset($typeRows[$ntid])) {
							$typeRows[$ntid]['fields'][] = (string)$row['name'];
						}
					}
				}
			}
			$models = $typeRows;
		}
		return $models;
	}

	/** @return array<int,true> */
	private function noteIdsWithCards(\SQLite3 $db): array {
		if (!isset($this->tables($db)['cards'])) {
			return [];
		}
		$out = [];
		$r = @$db->query('SELECT DISTINCT nid FROM cards');
		if ($r === false) {
			return [];
		}
		while ($row = $r->fetchArray(SQLITE3_ASSOC)) {
			$out[(int)$row['nid']] = true;
		}
		return $out;
	}

	private function countTable(\SQLite3 $db, string $table): int {
		if (!isset($this->tables($db)[$table])) {
			return 0;
		}
		$r = @$db->query('SELECT COUNT(*) AS n FROM ' . $table);
		if ($r === false) {
			return 0;
		}
		$row = $r->fetchArray(SQLITE3_ASSOC);
		return (int)($row['n'] ?? 0);
	}

	/** @return array<string,true> */
	private function tables(\SQLite3 $db): array {
		$tables = [];
		$r = @$db->query("SELECT name FROM sqlite_master WHERE type = 'table'");
		if ($r !== false) {
			while ($row = $r->fetchArray(SQLITE3_NUM)) {
				$tables[(string)$row[0]] = true;
			}
		}
		return $tables;
	}

	/** @return array<int,array{name:string,size:int}> */
	private function media(\ZipArchive $zip): array {
		$raw = $zip->getFromName('media');
		if (!is_string($raw) || $raw === '') {
			return [];
		}
		$map = json_decode($raw, true);
		if (!is_array($map)) {
			return [];
		}
		$out = [];
		foreach ($map as $key => $name) {
			$name = (string)$name;
			if ($name === '' || !preg_match('/\.(png|jpe?g|gif|webp|svg|bmp)$/i', $name)) {
				continue;
			}
			$stat = $zip->statName((string)$key);
			$size = (int)($stat['size'] ?? 0);
			if ($size <= 0 || $size > self::MAX_MEDIA_BYTES) {
				continue;
			}
			$out[] = ['name' => basename($name), 'size' => $size];
		}
		return $out;
	}

	/**
	 * @return array{zip:\ZipArchive,dir:string,db:string,format:string}
	 */
	private function open(string $path): array {
		if (!is_file($path)) {
			throw new AnkiPackageException('not_found');
		}
		$size = filesize($path);
		if ($size === false || $size > self::MAX_BYTES) {
			throw new AnkiPackageException('too_large');
		}
		if (!class_exists('ZipArchive')) {
			throw new AnkiPackageException('zip_missing');
		}
		$zip = new \ZipArchive();
		if ($zip->open($path) !== true) {
			throw new AnkiPackageException('not_zip');
		}

		$dir = rtrim(sys_get_temp_dir(), '/\\') . '/recall-anki-' . uniqid('', true) . '-' . bin2hex(random_bytes(4));
		if (!@mkdir($dir, 0700, true) && !is_dir($dir)) {
			$zip->close();
			throw new AnkiPackageException('temp_failed');
		}

		try {
			$entry = null;
			foreach (self::CANDIDATES as $candidate) {
				if ($zip->locateName($candidate) !== false) {
					$entry = $candidate;
					break;
				}
			}
			if ($entry === null) {
				throw new AnkiPackageException('no_collection');
			}
			$stat = $zip->statName($entry);
			if (is_array($stat) && (int)$stat['size'] > self::MAX_DB_BYTES) {
				throw new AnkiPackageException('too_large');
			}

			$raw = $dir . '/collection.raw';
			$this->extractEntry($zip, $entry, $raw);
			$dbPath = $dir . '/collection.sqlite';
			$format = match ($entry) {
				'collection.anki21b' => 'anki21b',
				'collection.anki21' => 'anki21',
				default => 'anki2',
			};

			if ($this->startsWithMagic($raw)) {
				rename($raw, $dbPath);
			} else {
				if ($format === 'anki2') {
					throw new AnkiPackageException('invalid_collection');
				}
				$decompressed = $dir . '/collection.decompressed';
				$this->zstdDecompress($raw, $decompressed);
				$this->copyFromMagic($decompressed, $dbPath);
				if (is_file($decompressed)) { unlink($decompressed); }
			}
			if (is_file($raw)) { unlink($raw); }

			return ['zip' => $zip, 'dir' => $dir, 'db' => $dbPath, 'format' => $format];
		} catch (\Throwable $e) {
			$zip->close();
			$this->cleanup($dir);
			throw $e;
		}
	}

	private function extractEntry(\ZipArchive $zip, string $name, string $dest): void {
		$in = $zip->getStream($name);
		if ($in === false) {
			throw new AnkiPackageException('unreadable');
		}
		$out = fopen($dest, 'wb');
		if ($out === false) {
			fclose($in);
			throw new AnkiPackageException('temp_failed');
		}
		$copied = 0;
		while (!feof($in)) {
			$chunk = fread($in, 1048576);
			if ($chunk === false) {
				break;
			}
			$copied += strlen($chunk);
			if ($copied > self::MAX_DB_BYTES) {
				fclose($in);
				fclose($out);
				throw new AnkiPackageException('too_large');
			}
			fwrite($out, $chunk);
		}
		fclose($in);
		fclose($out);
	}

	private function openDb(string $path): \SQLite3 {
		try {
			$db = new \SQLite3($path, SQLITE3_OPEN_READONLY);
			$db->enableExceptions(true);
			$db->busyTimeout(3000);
			return $db;
		} catch (\Throwable $e) {
			throw new AnkiPackageException('invalid_collection');
		}
	}

	private function zstdDecompress(string $in, string $out): void {
		$binary = $this->zstdBinary();
		if ($binary === null) {
			throw new AnkiPackageException('zstd_missing');
		}
		if (!function_exists('proc_open')) {
			throw new AnkiPackageException('zstd_missing');
		}
		$spec = [1 => ['pipe', 'w'], 2 => ['pipe', 'w']];
		$proc = @proc_open([$binary, '-d', '-q', '-f', '-o', $out, $in], $spec, $pipes);
		if (!is_resource($proc)) {
			throw new AnkiPackageException('zstd_missing');
		}
		stream_get_contents($pipes[1]);
		stream_get_contents($pipes[2]);
		fclose($pipes[1]);
		fclose($pipes[2]);
		$code = proc_close($proc);
		if ($code !== 0 || !is_file($out) || filesize($out) === 0) {
			throw new AnkiPackageException('zstd_failed');
		}
	}

	private function zstdBinary(): ?string {
		$override = getenv('RECALL_ZSTD_BINARY');
		if (is_string($override) && $override !== '') {
			return is_file($override) && is_executable($override) ? $override : null;
		}
		$found = [];
		$code = 1;
		@exec('command -v zstd 2>/dev/null', $found, $code);
		if ($code === 0 && isset($found[0]) && is_executable(trim($found[0]))) {
			return trim($found[0]);
		}
		foreach (['/opt/homebrew/bin/zstd', '/usr/local/bin/zstd', '/usr/bin/zstd'] as $candidate) {
			if (is_executable($candidate)) {
				return $candidate;
			}
		}
		return null;
	}

	private function startsWithMagic(string $path): bool {
		$fh = fopen($path, 'rb');
		if ($fh === false) {
			return false;
		}
		$head = (string)fread($fh, 16);
		fclose($fh);
		return $head === self::SQLITE_MAGIC;
	}

	/** Finds the SQLite header in a decompressed stream and copies from there. */
	private function copyFromMagic(string $in, string $out): void {
		$src = fopen($in, 'rb');
		$dst = fopen($out, 'wb');
		if ($src === false || $dst === false) {
			if (is_resource($src)) {
				fclose($src);
			}
			if (is_resource($dst)) {
				fclose($dst);
			}
			throw new AnkiPackageException('temp_failed');
		}

		$needle = self::SQLITE_MAGIC;
		$needleLen = strlen($needle);
		$buffer = '';
		$offset = 0;
		$found = false;
		while (!feof($src)) {
			$chunk = fread($src, 65536);
			if ($chunk === false) {
				break;
			}
			$buffer .= $chunk;
			$pos = strpos($buffer, $needle);
			if ($pos !== false) {
				$found = true;
				fseek($src, $offset + $pos + $needleLen);
				fwrite($dst, $needle);
				break;
			}
			if (strlen($buffer) > $needleLen) {
				$keep = $needleLen - 1;
				$offset += strlen($buffer) - $keep;
				$buffer = substr($buffer, -$keep);
			}
		}
		if (!$found) {
			fclose($src);
			fclose($dst);
			if (is_file($out)) { unlink($out); }
			throw new AnkiPackageException('unsupported_collection');
		}
		while (!feof($src)) {
			$chunk = fread($src, 1048576);
			if ($chunk === false) {
				break;
			}
			fwrite($dst, $chunk);
		}
		fclose($src);
		fclose($dst);
	}

	private function cleanup(string $dir): void {
		if (!is_dir($dir)) {
			return;
		}
		$items = new \RecursiveIteratorIterator(
			new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS),
			\RecursiveIteratorIterator::CHILD_FIRST
		);
		foreach ($items as $item) {
			if ($item->isDir()) {
				@rmdir($item->getPathname());
			} else {
				if (is_file($item->getPathname())) { unlink($item->getPathname()); }
			}
		}
		@rmdir($dir);
	}
}

/**
 * RuntimeException whose message is a stable code such as `zstd_missing`, so
 * callers can translate it without parsing prose.
 */
class AnkiPackageException extends \RuntimeException {
}
