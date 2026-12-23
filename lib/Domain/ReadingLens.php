<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Reading Lens: finds the terms of a learner's cards inside any text. Pure PHP, deterministic.
 *
 * A "term" is a short card side (one to five words) or a cloze answer. A word of the text matches a
 * word of a term when both are equal, or when they differ only by a common ending (flagged as "near",
 * so the interface can say that it is another form of the word).
 */
class ReadingLens {
	public const MAX_TEXT = 20000;
	public const MAX_TERM_WORDS = 5;
	public const MAX_UNKNOWN = 40;

	private const ENDINGS = ['s', 'es', 'n', 'en', 'e', 'er', 'ern', 'ed', 'd', 'ing'];

	private const ARTICLES = ['der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'einen', 'sich', 'the', 'a', 'an', 'to', 'il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'un', 'uno', 'una', 'les', 'el', 'los', 'las'];

	/** Function words per language: never a term on their own, never "a word without a card". */
	private const STOP = [
		'de' => 'der die das den dem des ein eine einer einem einen eines und oder aber auch als am an auf aus bei bin bis bist da damit dann dass dein deine denn dich dir doch dort du durch er es etwas euch euer für gegen gewesen hab habe haben hat hatte hatten hier hin hinter ich ihm ihn ihnen ihr ihre ihren ihrer im in ins ist ja jede jedem jeden jeder jedes jetzt kann kein keine können machen man manche mehr mein meine mich mir mit muss nach nicht nichts noch nun nur ob oft ohne sehr sein seine seinem seinen seiner seit sich sie sind so sogar solche soll sondern sonst über um uns unser unter viel vom von vor war waren was weg weil weiter welche wenn wer werde werden wie wieder will wir wird wo wollen wurde wurden während zu zum zur zwar zwischen wobei dabei dazu sowie beim sowohl diese dieser dieses diesem diesen',
		'en' => 'the a an and or but of to in on at by for from with without about into over under after before between through during above below is are was were be been being am do does did done have has had having will would shall should can could may might must not no nor so than that this these those then there here their them they he she it its his her hers him our ours your yours my mine we us you i me who whom whose which what when where why how all any both each few more most other some such only own same too very just also if because as until while again further once out off up down',
		'it' => 'il lo la i gli le un uno una di a da in con su per tra fra e ed o ma anche come che chi cui non più meno già poi quando dove perché mentre se sono sei è siamo siete era erano essere stato stata stati state ho hai ha abbiamo avete hanno aveva avevano avere questo questa questi queste quello quella quelli quelle suo sua suoi sue loro mio mia tuo tua nostro nostra del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle mi ti si ci vi ne lui lei noi voi essi ogni molto molti molte tanto tutto tutti tutta tutte altro altri altra altre così solo sempre mai ancora quindi però',
	];

	/** @var array<string,array<string,true>> */
	private static array $stop = [];

	/** The language of a text: the one whose function words it uses most (German when none do). */
	public static function language(array $words): string {
		$best = 'de';
		$top = 0;
		foreach (array_keys(self::STOP) as $lang) {
			$n = count(array_filter($words, static fn (string $w): bool => self::isStop($w, $lang)));
			if ($n > $top) {
				[$best, $top] = [$lang, $n];
			}
		}
		return $best;
	}

	public static function isStop(string $word, string $lang): bool {
		self::$stop[$lang] ??= array_fill_keys(explode(' ', self::STOP[$lang]), true);
		return isset(self::$stop[$lang][$word]);
	}

	/** @return string[] lowercased words of a string */
	public static function words(string $s): array {
		preg_match_all('/[\p{L}\p{N}\p{M}]+/u', mb_strtolower($s, 'UTF-8'), $m);
		return $m[0];
	}

	/** Markdown, HTML and cloze markup removed; a cloze shows its answer. */
	public static function reveal(string $s): string {
		$s = preg_replace('/\{\{c\d+::(.*?)(::.*?)?\}\}/su', '$1', $s) ?? $s;
		$s = Text::plain($s);
		$s = preg_replace('/\*\*([^*]+)\*\*/u', '$1', $s) ?? $s;
		$s = preg_replace('/(?<!\*)\*([^*\n]+)\*(?!\*)/u', '$1', $s) ?? $s;
		return preg_replace('/`([^`]+)`/u', '$1', $s) ?? $s;
	}

	/**
	 * The terms a card can be recognised by.
	 * @return array<int,string[]> each term as a list of words
	 */
	public static function terms(string $front, string $back): array {
		if (preg_match_all('/\{\{c\d+::(.*?)(::.*?)?\}\}/su', $front, $m) > 0) {
			$sides = $m[1]; /* a cloze card is about its gaps */
		} else {
			$sides = [$front, $back];
		}
		$out = [];
		foreach ($sides as $side) {
			$side = self::reveal((string)$side);
			$side = preg_replace('/\([^)]*\)|\[[^\]]*\]/u', ' ', $side) ?? $side;
			$parts = preg_split('~[/;|\n]+~u', $side) ?: [];
			foreach ($parts as $part) {
				if (str_contains($part, '?')) {
					continue; /* a question is not a term */
				}
				$alternatives = count(self::words($part)) <= 8 ? explode(',', $part) : [$part];
				foreach ($alternatives as $alt) {
					$w = self::words($alt);
					while (count($w) > 1 && in_array($w[0], self::ARTICLES, true)) {
						array_shift($w);
					}
					if ($w === [] || count($w) > self::MAX_TERM_WORDS) {
						continue;
					}
					if (mb_strlen(implode('', $w), 'UTF-8') < 2 || (count($w) === 1 && preg_match('/^\p{N}{1,2}$/u', $w[0]) === 1)) {
						continue;
					}
					$out[implode(' ', $w)] = $w;
				}
			}
		}
		return array_values($out);
	}

	/** 2 = same word, 1 = another form of it (common ending), 0 = different words. */
	public static function same(string $a, string $b): int {
		if ($a === $b) {
			return 2;
		}
		$la = mb_strlen($a, 'UTF-8');
		$lb = mb_strlen($b, 'UTF-8');
		if ($la > $lb) {
			[$a, $b, $la, $lb] = [$b, $a, $lb, $la];
		}
		if ($la < 4 || $lb - $la > 3 || preg_match('/\p{N}/u', $a . $b) === 1) {
			return 0;
		}
		if (str_starts_with($b, $a)) {
			return in_array(substr($b, strlen($a)), self::ENDINGS, true) ? 1 : 0;
		}
		/* gatto/gatti, casa/case: the final vowel of a longer word */
		if ($la === $lb && $la >= 5 && mb_substr($a, 0, -1, 'UTF-8') === mb_substr($b, 0, -1, 'UTF-8')
			&& str_contains('aeio', mb_substr($a, -1, 1, 'UTF-8')) && str_contains('aeio', mb_substr($b, -1, 1, 'UTF-8'))) {
			return 1;
		}
		return 0;
	}

	private static function key(string $word): string {
		return mb_substr($word, 0, 3, 'UTF-8');
	}

	/**
	 * Marks every occurrence of a term in the text; the longest term wins, matches never overlap.
	 *
	 * @param array<int,array{card:int,words:string[]}> $terms
	 * @return array{matches:array<int,array{start:int,end:int,cards:int[],near:bool,term:string}>,words:int,unknown:array<int,array{word:string,count:int,sentence:string,at:array<int,int[]>}>}
	 *         start/end are byte offsets into $text
	 */
	public static function scan(string $text, array $terms): array {
		$index = [];
		foreach ($terms as $t) {
			$k = implode(' ', $t['words']);
			$index[self::key($t['words'][0])][$k]['words'] = $t['words'];
			$index[self::key($t['words'][0])][$k]['cards'][$t['card']] = true;
		}

		preg_match_all('/[\p{L}\p{N}\p{M}]+/u', $text, $m, PREG_OFFSET_CAPTURE);
		$raw = $m[0];
		$low = array_map(static fn (array $x): string => mb_strtolower($x[0], 'UTF-8'), $raw);
		$n = count($raw);
		/* "quelle" is a function word in Italian and a spring in German: only the text's language counts */
		$lang = self::language($low);
		$matches = [];
		$unknown = [];
		for ($i = 0; $i < $n; $i++) {
			$best = null;
			foreach ($index[self::key($low[$i])] ?? [] as $k => $c) {
				$len = count($c['words']);
				if ($i + $len > $n || ($len === 1 && self::isStop($c['words'][0], $lang))) {
					continue;
				}
				$quality = 2;
				for ($j = 0; $j < $len; $j++) {
					$q = self::same($low[$i + $j], $c['words'][$j]);
					/* the words of one term must stand in one phrase */
					if ($q === 0 || ($j > 0 && preg_match('/^[\s\'’\-]+$/u', self::between($text, $raw[$i + $j - 1], $raw[$i + $j])) !== 1)) {
						continue 2;
					}
					$quality = min($quality, $q);
				}
				if ($best === null || $len > $best['len'] || ($len === $best['len'] && $quality > $best['quality'])) {
					$best = ['len' => $len, 'quality' => $quality, 'cards' => $c['cards'], 'term' => (string)$k];
				} elseif ($len === $best['len'] && $quality === $best['quality']) {
					$best['cards'] += $c['cards'];
				}
			}
			if ($best !== null) {
				$last = $raw[$i + $best['len'] - 1];
				$matches[] = [
					'start' => $raw[$i][1],
					'end' => $last[1] + strlen($last[0]),
					'cards' => array_keys($best['cards']),
					'near' => $best['quality'] === 1,
					'term' => $best['term'],
				];
				$i += $best['len'] - 1;
				continue;
			}
			$w = $low[$i];
			if (mb_strlen($w, 'UTF-8') >= 4 && preg_match('/\p{N}/u', $w) !== 1 && !self::isStop($w, $lang)) {
				$unknown[$w] ??= ['word' => $raw[$i][0], 'count' => 0, 'sentence' => self::sentence($text, $raw[$i][1], strlen($raw[$i][0])), 'at' => []];
				$unknown[$w]['count']++;
				$unknown[$w]['at'][] = [$raw[$i][1], $raw[$i][1] + strlen($raw[$i][0])];
			}
		}
		$unknown = array_values($unknown);
		/* most frequent first, then longer words, then the order of the text */
		usort($unknown, static fn (array $a, array $b): int => [$b['count'], mb_strlen($b['word'], 'UTF-8'), $a['at'][0][0]] <=> [$a['count'], mb_strlen($a['word'], 'UTF-8'), $b['at'][0][0]]);

		return ['matches' => $matches, 'words' => $n, 'unknown' => array_slice($unknown, 0, self::MAX_UNKNOWN)];
	}

	private static function between(string $text, array $a, array $b): string {
		$from = $a[1] + strlen($a[0]);
		return substr($text, $from, $b[1] - $from);
	}

	/** The sentence around a byte offset, at most 200 characters. */
	public static function sentence(string $text, int $at, int $len): string {
		$before = substr($text, 0, $at);
		$after = substr($text, $at + $len);
		$head = preg_match('/(?:[.!?…]["”»)]*\s+|\n)(?!.*(?:[.!?…]["”»)]*\s+|\n))/su', $before, $m, PREG_OFFSET_CAPTURE) === 1
			? substr($before, $m[0][1] + strlen($m[0][0])) : $before;
		$tail = preg_match('/^.*?(?:[.!?…]["”»)]*(?=\s|$)|(?=\n)|$)/su', $after, $m2) === 1 ? $m2[0] : $after;
		$word = substr($text, $at, $len);
		if (mb_strlen($head, 'UTF-8') > 100) {
			$head = '…' . mb_substr($head, -90, null, 'UTF-8');
		}
		if (mb_strlen($tail, 'UTF-8') > 100) {
			$tail = mb_substr($tail, 0, 90, 'UTF-8') . '…';
		}
		return trim($head . $word . $tail);
	}
}
