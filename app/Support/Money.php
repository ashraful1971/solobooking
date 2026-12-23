<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

/**
 * Money is always stored and passed around as an integer number of minor units
 * (cents). This avoids floating-point rounding errors and matches how Stripe
 * represents amounts. These helpers convert to/from the decimal form used in
 * the UI — using integer math only, never floats, for the output direction.
 *
 * @since 1.0.0
 */
final class Money {

	/**
	 * Convert a user/decimal input (e.g. "19.99" or 19.99) to integer cents.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $value Amount with at most two decimals.
	 * @return int
	 */
	public static function toCents( $value ): int {
		return (int) round( (float) $value * 100 );
	}

	/**
	 * Convert integer cents to a plain decimal string, e.g. 1999 => "19.99".
	 *
	 * @since 1.0.0
	 *
	 * @param int $cents Amount in minor units.
	 * @return string
	 */
	public static function toDecimal( int $cents ): string {
		$sign  = $cents < 0 ? '-' : '';
		$abs   = abs( $cents );
		$whole = intdiv( $abs, 100 );
		$frac  = str_pad( (string) ( $abs % 100 ), 2, '0', STR_PAD_LEFT );

		return $sign . $whole . '.' . $frac;
	}

	/**
	 * Symbols mirror the UI's currency list (resources/js/lib/money.ts).
	 *
	 * @since 1.0.0
	 */
	const SYMBOLS = [
		'USD' => '$',
		'EUR' => '€',
		'GBP' => '£',
		'AUD' => 'A$',
		'CAD' => 'C$',
		'CHF' => 'CHF ',
		'INR' => '₹',
	];

	/**
	 * Get a currency's symbol, the code itself when unknown.
	 *
	 * @since 1.0.0
	 *
	 * @param string $currency ISO currency code.
	 * @return string
	 */
	public static function symbol( string $currency ): string {
		$code = strtoupper( $currency );

		return self::SYMBOLS[ $code ] ?? ( $code . ' ' );
	}

	/**
	 * Format integer cents for display with the currency symbol, e.g.
	 * (1999, 'EUR') => "€19.99".
	 *
	 * @since 1.0.0
	 *
	 * @param int    $cents    Amount in minor units.
	 * @param string $currency ISO currency code.
	 * @return string
	 */
	public static function format( int $cents, string $currency = 'USD' ): string {
		return self::symbol( $currency ) . self::toDecimal( $cents );
	}
}
