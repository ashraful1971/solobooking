<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Constants\DepositType;
use Techimium\SoloBooking\App\Support\Pricing;

final class PricingTest extends TestCase {

	public function test_zero_price_has_no_deposit(): void {
		$this->assertSame( 0, Pricing::deposit( 0, DepositType::PERCENT, 50 ) );
		$this->assertSame( 0, Pricing::deposit( 0, DepositType::FIXED, 1000 ) );
	}

	public function test_fixed_deposit_is_capped_at_price(): void {
		$this->assertSame( 1000, Pricing::deposit( 5000, DepositType::FIXED, 1000 ) );
		$this->assertSame( 5000, Pricing::deposit( 5000, DepositType::FIXED, 9999 ) );
	}

	/**
	 * @dataProvider percentProvider
	 */
	public function test_percent_deposit_rounds_to_whole_cents( int $price, int $percent, int $expected ): void {
		$this->assertSame( $expected, Pricing::deposit( $price, DepositType::PERCENT, $percent ) );
	}

	public function percentProvider(): array {
		return array(
			'clean half'        => array( 10000, 50, 5000 ),
			'full'              => array( 10000, 100, 10000 ),
			'zero percent'      => array( 10000, 0, 0 ),
			'exact third-ish'   => array( 1000, 33, 330 ),
			'rounds up'         => array( 999, 33, 330 ),   // 329.67 -> 330
			'rounds from .89'   => array( 333, 33, 110 ),   // 109.89 -> 110
		);
	}

	public function test_percent_is_clamped_to_valid_range(): void {
		$this->assertSame( 10000, Pricing::deposit( 10000, DepositType::PERCENT, 150 ) );
		$this->assertSame( 0, Pricing::deposit( 10000, DepositType::PERCENT, -10 ) );
	}
}
