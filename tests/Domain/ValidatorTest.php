<?php

declare(strict_types=1);

namespace OCA\Recall\Tests\Domain;

use OCA\Recall\Domain\Validator;
use OCA\Recall\Tests\TestCase;

class ValidatorTest extends TestCase {
	public function tests(): array {
		return [
			'text trims, normalises newlines and cuts at the limit' => function (): void {
				$this->assertSame("a\nb", Validator::text("  a\r\nb  "));
				$this->assertSame('ab', Validator::text("a\x00\x07b"));
				$this->assertSame('abc', Validator::text('abcdef', 3));
				$this->assertSame('', Validator::text("   \n  "));
			},
			'checksum ignores case and repeated spaces' => function (): void {
				$this->assertSame(Validator::checksum('Hello   World'), Validator::checksum('  hello world '));
				$this->assertTrue(Validator::checksum('a') !== Validator::checksum('b'));
				$this->assertSame(40, strlen(Validator::checksum('x')));
			},
			'tags are cleaned, deduplicated and capped' => function (): void {
				$this->assertSame('storia,1789', Validator::tags(' #storia, 1789 ; storia,. '));
				$many = Validator::tags(implode(',', array_map(static fn (int $i): string => 't' . $i, range(1, 20))));
				$this->assertCount(10, explode(',', $many));
			},
			'title falls back and colour/lang are validated' => function (): void {
				$this->assertSame('Untitled', Validator::title('   '));
				$this->assertSame('#0d9488', Validator::color('red'));
				$this->assertSame('#aabbcc', Validator::color('#AABBCC'));
				$this->assertSame('it', Validator::lang('IT'));
				$this->assertSame('fr', Validator::lang('fr'));
				$this->assertSame('de', Validator::lang('xx'));
			},
			'daily limit and rating are clamped' => function (): void {
				$this->assertSame(100, Validator::dailyLimit(0));
				$this->assertSame(10, Validator::dailyLimit(1));
				$this->assertSame(500, Validator::dailyLimit(9999));
				$this->assertSame(50, Validator::dailyLimit('50'));
				$this->assertSame(1, Validator::rating(-5));
				$this->assertSame(4, Validator::rating(99));
				$this->assertSame(3, Validator::rating('3'));
			},
			'client id accepts uuids and replaces garbage' => function (): void {
				$uuid = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
				$this->assertSame($uuid, Validator::clientId($uuid));
				$other = Validator::clientId('<script>');
				$this->assertSame(32, strlen($other));
				$this->assertTrue($other !== '<script>');
			},
			'bulk entry parses pipe and tab lines' => function (): void {
				$cards = Validator::bulk("Capital of France | Paris\nWater\tH2O\ninvalid line\n  |  \nA | B | C");
				$this->assertCount(3, $cards);
				$this->assertSame('Capital of France', $cards[0]['front']);
				$this->assertSame('Paris', $cards[0]['back']);
				$this->assertSame('B | C', $cards[2]['back']);
			},
		];
	}
}
