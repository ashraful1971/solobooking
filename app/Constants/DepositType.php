<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * Ways to set a service's deposit.
 *
 * @since 1.0.0
 */
final class DepositType {

	/**
	 * An amount.
	 *
	 * @since 1.0.0
	 */
	const FIXED = 'fixed';

	/**
	 * A share of the price.
	 *
	 * @since 1.0.0
	 */
	const PERCENT = 'percent';

	/**
	 * Check whether a type exists.
	 *
	 * @since 1.0.0
	 *
	 * @param string $type Type to check.
	 * @return bool
	 */
	public static function isValid( string $type ): bool {
		return in_array( $type, [ self::FIXED, self::PERCENT ], true );
	}
}
