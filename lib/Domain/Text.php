<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * Small, deterministic text helpers shared by imports, quiz rendering and the UI.
 * Pure PHP: no Nextcloud, no locale dependent calls, no extension beyond mbstring.
 */
class Text {
	/** Lowercases, removes markup and punctuation, collapses whitespace. */
	public static function normalize(string $text): string {
		$s = self::plain($text);
		$s = self::lower($s);
		$s = preg_replace('/[^\p{L}\p{N}]+/u', ' ', $s) ?? $s;
		$s = preg_replace('/\s+/u', ' ', $s) ?? $s;
		return trim($s);
	}

	/** Stable fingerprint used for duplicate detection inside a deck. */
	public static function checksumFront(string $front): string {
		return sha1(self::normalize($front));
	}

	/**
	 * Cuts at a word boundary when possible, appends an ellipsis when truncated.
	 * The returned string is at most $max characters plus the ellipsis.
	 */
	public static function truncate(string $text, int $max = 120, string $ellipsis = '…'): string {
		if ($max <= 0) {
			return '';
		}
		if (self::length($text) <= $max) {
			return $text;
		}
		$cut = self::substr($text, 0, $max);
		$space = self::strrpos($cut, ' ');
		if ($space !== false && $space >= (int)floor($max * 0.5)) {
			$cut = self::substr($cut, 0, $space);
		}
		return rtrim($cut) . $ellipsis;
	}

	/** URL safe slug: ASCII letters, digits and single dashes. */
	public static function slug(string $text, int $max = 80): string {
		$s = self::transliterate(self::lower(self::plain($text)));
		$s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? $s;
		$s = trim($s, '-');
		if ($max > 0 && strlen($s) > $max) {
			$s = substr($s, 0, $max);
			$s = rtrim($s, '-');
		}
		return $s;
	}

	/**
	 * Parses free-form tags ("#history, French Revolution; history") into a
	 * comma separated, lowercased, deduplicated list.
	 */
	public static function parseTags(string $raw, int $max = 10): array {
		$parts = preg_split('/[,;\s]+/u', trim($raw)) ?: [];
		$out = [];
		foreach ($parts as $part) {
			$part = ltrim(trim($part), '#');
			$part = preg_replace('/\s+/u', '-', $part) ?? $part;
			$part = self::lower(trim($part, '-'));
			if ($part === '' || in_array($part, $out, true)) {
				continue;
			}
			$out[] = $part;
			if (count($out) >= max(1, $max)) {
				break;
			}
		}
		return $out;
	}

	/**
	 * Escapes everything first, then re-enables a deliberately tiny Markdown
	 * subset: **bold**, *italic*, `code` and line breaks.
	 */
	public static function renderMarkdownSafe(string $text): string {
		$s = htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

		$codes = [];
		$s = preg_replace_callback('/`([^`\n]+)`/', static function (array $m) use (&$codes): string {
			$key = "\x1A" . count($codes) . "\x1A";
			$codes[$key] = '<code>' . $m[1] . '</code>';
			return $key;
		}, $s) ?? $s;

		$s = preg_replace('/\*\*([^\n]+?)\*\*/', '<b>$1</b>', $s) ?? $s;
		$s = preg_replace('/(?<!\*)\*(?!\*)([^\n*]+?)(?<!\*)\*(?!\*)/', '<i>$1</i>', $s) ?? $s;

		if ($codes !== []) {
			$s = strtr($s, $codes);
		}
		return nl2br($s, false);
	}

	/** Plain text from a small HTML fragment (entities decoded, tags removed). */
	public static function plain(string $html): string {
		$s = preg_replace('/<(script|style)\b[^>]*>.*?<\/\1>/is', '', $html) ?? $html;
		$s = preg_replace('/<br\s*\/?>/i', "\n", $s) ?? $s;
		$s = preg_replace('/<\/(p|div|li|tr|h[1-6])>/i', "\n", $s) ?? $s;
		$s = html_entity_decode($s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
		$s = str_replace("\u{00A0}", ' ', $s);
		$s = strip_tags($s);
		$s = str_replace(["\r\n", "\r"], "\n", $s);
		$s = preg_replace('/[ \t]+/u', ' ', $s) ?? $s;
		$s = preg_replace('/\n{3,}/', "\n\n", $s) ?? $s;
		return trim($s);
	}

	/** Allows only <br>, <b>, <i>, <code> in already decoded note text. */
	public static function safeHtml(string $html): string {
		$s = preg_replace('/<(script|style)\b[^>]*>.*?<\/\1>/is', '', $html) ?? $html;
		$s = preg_replace('/<br\s*\/?>/i', '<br>', $s) ?? $s;
		$s = preg_replace('/<\/(p|div|li|tr|h[1-6])>/i', '<br>', $s) ?? $s;
		$s = html_entity_decode($s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
		$s = str_replace("\u{00A0}", ' ', $s);
		$s = strip_tags($s, '<b><i><code><br>');
		$s = preg_replace('/<(b|i|code)\b[^>]*>/i', '<$1>', $s) ?? $s;
		$s = preg_replace('/<\/(b|i|code)\s*>/i', '</$1>', $s) ?? $s;
		$s = preg_replace('/<br\s*\/?>/i', '<br>', $s) ?? $s;
		$s = preg_replace('/[ \t]+/u', ' ', $s) ?? $s;
		$s = preg_replace('/(\s*<br>\s*){3,}/i', '<br><br>', $s) ?? $s;
		return trim($s);
	}

	public static function length(string $s): int {
		return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s);
	}

	public static function substr(string $s, int $start, ?int $length = null): string {
		if (function_exists('mb_substr')) {
			return mb_substr($s, $start, $length, 'UTF-8');
		}
		return $length === null ? substr($s, $start) : substr($s, $start, $length);
	}

	private static function lower(string $s): string {
		return function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s);
	}

	private static function strrpos(string $haystack, string $needle): int|false {
		return function_exists('mb_strrpos') ? mb_strrpos($haystack, $needle, 0, 'UTF-8') : strrpos($haystack, $needle);
	}

	private static function transliterate(string $s): string {
		$map = [
			'à' => 'a', 'á' => 'a', 'â' => 'a', 'ã' => 'a', 'ä' => 'a', 'å' => 'a', 'ā' => 'a', 'ă' => 'a', 'ą' => 'a',
			'ç' => 'c', 'ć' => 'c', 'č' => 'c',
			'ď' => 'd', 'đ' => 'd',
			'è' => 'e', 'é' => 'e', 'ê' => 'e', 'ë' => 'e', 'ē' => 'e', 'ĕ' => 'e', 'ė' => 'e', 'ę' => 'e', 'ě' => 'e',
			'ğ' => 'g',
			'ì' => 'i', 'í' => 'i', 'î' => 'i', 'ï' => 'i', 'ī' => 'i', 'į' => 'i',
			'ł' => 'l', 'ñ' => 'n', 'ń' => 'n', 'ň' => 'n',
			'ò' => 'o', 'ó' => 'o', 'ô' => 'o', 'õ' => 'o', 'ö' => 'o', 'ø' => 'o', 'ō' => 'o', 'ő' => 'o',
			'ř' => 'r', 'ś' => 's', 'š' => 's', 'ş' => 's',
			'ť' => 't', 'ţ' => 't',
			'ù' => 'u', 'ú' => 'u', 'û' => 'u', 'ü' => 'u', 'ū' => 'u', 'ů' => 'u', 'ű' => 'u',
			'ý' => 'y', 'ÿ' => 'y',
			'ž' => 'z', 'ź' => 'z', 'ż' => 'z',
			'ß' => 'ss', 'æ' => 'ae', 'œ' => 'oe',
		];
		return strtr($s, $map);
	}
}
