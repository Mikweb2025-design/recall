<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Printable quiz (A4) built from flashcards. No PDF library: the backend either
 * sends this HTML with print CSS to the browser or prints it to PDF server-side.
 */
class QuizPaper {
	private const LABELS = [
		'en' => ['questions' => 'Questions', 'answers' => 'Answers', 'name' => 'Name', 'date' => 'Date', 'page' => 'Recall quiz'],
		'de' => ['questions' => 'Fragen', 'answers' => 'Antworten', 'name' => 'Name', 'date' => 'Datum', 'page' => 'Recall-Quiz'],
		'it' => ['questions' => 'Domande', 'answers' => 'Risposte', 'name' => 'Nome', 'date' => 'Data', 'page' => 'Quiz Recall'],
	];

	private const DEFAULT_OPTIONS = [
		'count' => 20,
		'tags' => [],
		'seed' => 1,
		'title' => 'Recall',
		'language' => 'en',
		'columns' => 1,
		'answers' => true,
	];

	/** @var array<string,mixed> */
	private array $options;

	/** @param array<string,mixed> $options */
	public function __construct(array $options = []) {
		$options = array_merge(self::DEFAULT_OPTIONS, $options);
		$options['count'] = max(0, min(500, (int)$options['count']));
		$options['seed'] = (int)$options['seed'];
		$options['columns'] = ((int)$options['columns'] === 2) ? 2 : 1;
		$options['answers'] = (bool)$options['answers'];
		$options['language'] = isset(self::LABELS[(string)$options['language']]) ? (string)$options['language'] : 'en';
		$options['tags'] = self::tagList($options['tags']);
		$options['title'] = (string)$options['title'];
		$this->options = $options;
	}

	/**
	 * Filters by tag and takes the first $count cards after a seeded shuffle.
	 *
	 * @param array<int,array{front?:string,back?:string,tags?:string}> $cards
	 * @return array<int,array{front:string,back:string,tags:string}>
	 */
	public function select(array $cards): array {
		$want = $this->options['tags'];
		$filtered = [];
		foreach (array_values($cards) as $id => $card) {
			$tags = self::tagList($card['tags'] ?? '');
			if ($want !== [] && array_intersect($want, $tags) === []) {
				continue;
			}
			$filtered[] = [
				'front' => (string)($card['front'] ?? ''),
				'back' => (string)($card['back'] ?? ''),
				'tags' => implode(',', $tags),
				'_id' => $id,
			];
		}

		$seed = $this->options['seed'];
		usort($filtered, static function (array $a, array $b) use ($seed): int {
			$ka = sha1($seed . '|' . $a['_id'] . '|' . $a['front']);
			$kb = sha1($seed . '|' . $b['_id'] . '|' . $b['front']);
			return ($ka <=> $kb) ?: ($a['_id'] <=> $b['_id']);
		});

		$out = [];
		foreach ($filtered as $card) {
			if (count($out) >= $this->options['count']) {
				break;
			}
			unset($card['_id']);
			$out[] = $card;
		}
		return $out;
	}

	/**
	 * Standalone HTML document with @page A4 and print colours.
	 *
	 * @param array<int,array{front?:string,back?:string,tags?:string}> $cards
	 */
	public function html(array $cards): string {
		$selected = $this->select($cards);
		$labels = self::LABELS[$this->options['language']];
		$title = htmlspecialchars($this->options['title'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
		$lang = $this->options['language'];
		$columns = (int)$this->options['columns'];
		$bodyClass = $columns === 2 ? ' two-col' : '';
		$date = gmdate('Y-m-d');

		$questions = '';
		$answers = '';
		foreach ($selected as $i => $card) {
			$n = $i + 1;
			$front = nl2br(htmlspecialchars($card['front'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'), false);
			$back = nl2br(htmlspecialchars($card['back'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'), false);
			$questions .= '<li class="q"><span class="num">' . $n . '.</span><div class="text">' . $front . '</div></li>' . "\n";
			if ($this->options['answers']) $answers .= '<li class="a"><span class="num">' . $n . '.</span><div class="text">' . $back . '</div></li>' . "\n";
		}

		return '<!DOCTYPE html>' . "\n"
			. '<html lang="' . htmlspecialchars($lang, ENT_QUOTES, 'UTF-8') . '">' . "\n"
			. '<head>' . "\n"
			. '<meta charset="utf-8">' . "\n"
			. '<meta name="viewport" content="width=device-width, initial-scale=1">' . "\n"
			. '<title>' . $title . '</title>' . "\n"
			. '<style>' . "\n"
			. '@page { size: A4; margin: 16mm 14mm 18mm; }' . "\n"
			. '* { box-sizing: border-box; }' . "\n"
			. 'html, body { margin: 0; padding: 0; }' . "\n"
			. 'body { font-family: "Helvetica Neue", Arial, system-ui, sans-serif; font-size: 11pt; line-height: 1.45; color: #111; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }' . "\n"
			. 'header { border-bottom: 2px solid #0d9488; padding-bottom: 6mm; margin-bottom: 7mm; }' . "\n"
			. 'h1 { font-size: 20pt; margin: 0 0 2mm; color: #0f172a; }' . "\n"
			. '.meta { display: flex; gap: 10mm; font-size: 9pt; color: #475569; }' . "\n"
			. '.meta span { min-width: 30mm; border-bottom: 1px dotted #94a3b8; }' . "\n"
			. 'h2 { font-size: 14pt; margin: 0 0 4mm; color: #0f172a; }' . "\n"
			. 'ol { list-style: none; margin: 0; padding: 0; }' . "\n"
			. 'li { display: flex; gap: 2.5mm; break-inside: avoid; padding: 2.5mm 0; border-bottom: 1px solid #e2e8f0; }' . "\n"
			. '.num { font-weight: 700; color: #0d9488; min-width: 8mm; }' . "\n"
			. '.text { flex: 1; }' . "\n"
			. '.two-col ol { column-count: 2; column-gap: 10mm; }' . "\n"
			. '.two-col .q { break-inside: avoid; }' . "\n"
			. '.answers { break-before: page; page-break-before: always; margin-top: 8mm; }' . "\n"
			. '.answers li { padding: 1.5mm 0; }' . "\n"
			. '@media screen { body { max-width: 210mm; margin: 0 auto; padding: 10mm; } .answers { border-top: 2px dashed #cbd5e1; padding-top: 8mm; } }' . "\n"
			. '@media print { .no-print { display: none !important; } body { padding: 0; } }' . "\n"
			. '</style>' . "\n"
			. '</head>' . "\n"
			. '<body class="' . ($bodyClass !== '' ? 'two-col' : 'one-col') . '">' . "\n"
			. '<header>' . "\n"
			. '<h1>' . $title . '</h1>' . "\n"
			. '<div class="meta"><span>' . $labels['name'] . ': ____________________</span><span>' . $labels['date'] . ': ' . $date . '</span></div>' . "\n"
			. '</header>' . "\n"
			. '<section class="questions">' . "\n"
			. '<h2>' . $labels['questions'] . ' (' . count($selected) . ')</h2>' . "\n"
			. '<ol>' . "\n" . $questions . '</ol>' . "\n"
			. '</section>' . "\n"
			. ($this->options['answers'] ? (
				'<section class="answers">' . "\n"
				. '<h2>' . $labels['answers'] . '</h2>' . "\n"
				. '<ol>' . "\n" . $answers . '</ol>' . "\n"
				. '</section>' . "\n"
			) : '')
			. '</body>' . "\n"
			. '</html>' . "\n";
	}

	/**
	 * Plain-text fallback for clients that cannot render the HTML.
	 *
	 * @param array<int,array{front?:string,back?:string,tags?:string}> $cards
	 */
	public function toText(array $cards): string {
		$selected = $this->select($cards);
		$labels = self::LABELS[$this->options['language']];
		$lines = [(string)$this->options['title'], ''];
		$lines[] = $labels['questions'] . ':';
		foreach ($selected as $i => $card) {
			$lines[] = ($i + 1) . '. ' . trim(preg_replace('/\s+/u', ' ', Text::plain($card['front'])) ?? $card['front']);
		}
		$lines[] = '';
		$lines[] = $labels['answers'] . ':';
		foreach ($selected as $i => $card) {
			$lines[] = ($i + 1) . '. ' . trim(preg_replace('/\s+/u', ' ', Text::plain($card['back'])) ?? $card['back']);
		}
		return implode("\n", $lines) . "\n";
	}

	/** @param string|array<int,string>|mixed $tags @return string[] */
	private static function tagList(mixed $tags): array {
		if (is_array($tags)) {
			$parts = [];
			foreach ($tags as $tag) {
				$parts = array_merge($parts, Text::parseTags((string)$tag, 50));
			}
			return array_values(array_unique($parts));
		}
		return Text::parseTags((string)$tags, 50);
	}
}
