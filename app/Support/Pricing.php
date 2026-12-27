<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\DepositType;

/**
 * Works out what is due when booking.
 *
 * @since 1.0.0
 */
final class Pricing {

	/**
	 * Calculate the deposit payable, in integer cents.
	 *
	 * @since 1.0.0
	 *
	 * @param int    $priceCents   Total service price, in cents.
	 * @param string $depositType  DepositType::FIXED or DepositType::PERCENT.
	 * @param int    $depositValue Cents when fixed; whole percent (0-100) when percent.
	 * @return int
	 */
	public static function deposit( int $priceCents, string $depositType, int $depositValue ): int {
		if ( $priceCents <= 0 ) {
			return 0;
		}

		if ( $depositType === DepositType::PERCENT ) {
			$percent = max( 0, min( 100, $depositValue ) );

			return (int) round( $priceCents * $percent / 100 );
		}

		return max( 0, min( $depositValue, $priceCents ) );
	}
}
