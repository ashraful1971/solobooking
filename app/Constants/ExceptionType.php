<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * Kinds of schedule exception.
 *
 * @since 1.0.0
 */
final class ExceptionType {

	/**
	 * Time off.
	 *
	 * @since 1.0.0
	 */
	const BLOCK = 'block';

	/**
	 * Extra hours.
	 *
	 * @since 1.0.0
	 */
	const OPEN = 'open';

	/**
	 * Check whether a type exists.
	 *
	 * @since 1.0.0
	 *
	 * @param string $type Type to check.
	 * @return bool
	 */
	public static function isValid( string $type ): bool {
		return in_array( $type, [ self::BLOCK, self::OPEN ], true );
	}
}
