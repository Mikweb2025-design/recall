<?php

declare(strict_types=1);
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Recall\Domain;

/**
 * PDF -> cards is a 1.1 feature. The 1.0 interface exists so controllers and the
 * UI can ask whether it is available without branching on the version.
 *
 * The text chunker is fully implemented and tested: chunks of ~2500 characters
 * with 200 characters of overlap, ready for the future AI prompt.
 */
class PdfCards {
	public const CHUNK_SIZE = 2500;
	public const CHUNK_OVERLAP = 200;
	public const VERSION = '1.1';

	/** No AI provider is wired in 1.0/1.1 placeholder. */
	public static function isAvailable(): bool {
		return false;
	}

	/**
	 * Placeholder for the PDF extraction + AI card generation pipeline.
	 *
	 * @return array<int,array{front:string,back:string,tag:string}>
	 */
	public function extract(string $path): array {
		return [];
	}

	/**
	 * Same placeholder as extract(), named for the import flow.
	 *
	 * @return array<int,array{front:string,back:string,tag:string}>
	 */
	public function cards(string $path): array {
		return $this->extract($path);
	}

	public function featureVersion(): string {
		return self::VERSION;
	}

	/**
	 * Splits text into overlapping chunks. The last chunk contains the tail of
	 * the text, so concatenating the chunks always covers the whole input.
	 *
	 * @return string[]
	 */
	public function chunk(string $text, int $size = self::CHUNK_SIZE, int $overlap = self::CHUNK_OVERLAP): array {
		$text = str_replace(["\r\n", "\r"], "\n", $text);
		if ($text === '') {
			return [];
		}
		$size = max(1, $size);
		$overlap = max(0, min($overlap, $size - 1));
		$step = $size - $overlap;
		$length = Text::length($text);
		if ($length <= $size) {
			return [$text];
		}

		$out = [];
		$offset = 0;
		while ($offset < $length) {
			$out[] = Text::substr($text, $offset, $size);
			if ($offset + $size >= $length) {
				break;
			}
			$offset += $step;
		}
		return $out;
	}
}
