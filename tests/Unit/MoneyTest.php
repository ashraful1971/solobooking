<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Support\Money;

final class MoneyTest extends TestCase {

	/**
	 * @dataProvider centsProvider
	 * @param mixed $input
	 */
	public function test_to_cents( $input, int $expected ): void {
		$this->assertSame( $expected, Money::toCents( $input ) );
	}

	public function centsProvider(): array {
		return [
			'decimal string'     => [ '19.99', 1999 ],
			'float'              => [ 19.99, 1999 ],
			'integer string'     => [ '5', 500 ],
			'integer'            => [ 5, 500 ],
			'hundred'            => [ '100.00', 10000 ],
			'one tenth'          => [ '0.1', 10 ],
			'one cent'           => [ '0.01', 1 ],
			'zero'               => [ '0', 0 ],
			'float imprecision'  => [ 0.29, 29 ],
		];
	}

	/**
	 * @dataProvider decimalProvider
	 */
	public function test_to_decimal( int $cents, string $expected ): void {
		$this->assertSame( $expected, Money::toDecimal( $cents ) );
	}

	public function decimalProvider(): array {
		return [
			[ 1999, '19.99' ],
			[ 0, '0.00' ],
			[ 5, '0.05' ],
			[ 10, '0.10' ],
			[ 100, '1.00' ],
			[ 10000, '100.00' ],
			[ 1, '0.01' ],
		];
	}
}
