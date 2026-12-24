<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * What a payment is for.
 *
 * @since 1.0.0
 */
final class PaymentPurpose {

	/**
	 * Part of the price, due when booking.
	 *
	 * @since 1.0.0
	 */
	const DEPOSIT = 'deposit';

	/**
	 * The whole price in one payment.
	 *
	 * @since 1.0.0
	 */
	const FULL = 'full';

	/**
	 * What was left of the price after the deposit.
	 *
	 * @since 1.0.0
	 */
	const BALANCE = 'balance';

	/**
	 * Tell what a payment made with a booking is for.
	 *
	 * @since 1.0.0
	 *
	 * @param int $due   Amount due when booking, in minor units.
	 * @param int $price Price of the service, in minor units.
	 * @return string
	 */
	public static function whenBooking( int $due, int $price ): string {
		return $due < $price ? self::DEPOSIT : self::FULL;
	}

	/**
	 * Get the translated name of a purpose.
	 *
	 * @since 1.0.0
	 *
	 * @param string $purpose One of the constants.
	 * @return string
	 */
	public static function label( string $purpose ): string {
		$labels = [
			self::DEPOSIT => __( 'Deposit', 'solo-booking' ),
			self::FULL    => __( 'Full payment', 'solo-booking' ),
			self::BALANCE => __( 'Balance', 'solo-booking' ),
		];

		return $labels[ $purpose ] ?? ucfirst( $purpose );
	}
}
