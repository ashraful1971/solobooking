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
		return array(
			'decimal string'     => array( '19.99', 1999 ),
			'float'              => array( 19.99, 1999 ),
			'integer string'     => array( '5', 500 ),
			'integer'            => array( 5, 500 ),
			'hundred'            => array( '100.00', 10000 ),
			'one tenth'          => array( '0.1', 10 ),
			'one cent'           => array( '0.01', 1 ),
			'zero'               => array( '0', 0 ),
			'float imprecision'  => array( 0.29, 29 ),
		);
	}

	/**
	 * @dataProvider decimalProvider
	 */
	public function test_to_decimal( int $cents, string $expected ): void {
		$this->assertSame( $expected, Money::toDecimal( $cents ) );
	}

	public function decimalProvider(): array {
		return array(
			array( 1999, '19.99' ),
			array( 0, '0.00' ),
			array( 5, '0.05' ),
			array( 10, '0.10' ),
			array( 100, '1.00' ),
			array( 10000, '100.00' ),
			array( 1, '0.01' ),
		);
	}
}
