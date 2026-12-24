<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * Designs of the booking form.
 *
 * @since 1.0.0
 */
final class FormDesign {

	/**
	 * The Coast design.
	 *
	 * @since 1.0.0
	 */
	const COAST = 'coast';

	/**
	 * The Bloom design.
	 *
	 * @since 1.0.0
	 */
	const BLOOM = 'bloom';

	/**
	 * The Tempo design.
	 *
	 * @since 1.0.0
	 */
	const TEMPO = 'tempo';

	/**
	 * Design used when none is chosen.
	 *
	 * @since 1.0.0
	 */
	const FALLBACK = self::COAST;

	/**
	 * Get every design.
	 *
	 * @since 1.0.0
	 *
	 * @return string[]
	 */
	public static function all(): array {
		return [ self::COAST, self::BLOOM, self::TEMPO ];
	}

	/**
	 * Get the design a value names, null when there is none.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $value Name in any case, with or without spaces around it.
	 * @return string|null
	 */
	public static function sanitize( $value ): ?string {
		if ( ! is_string( $value ) ) {
			return null;
		}

		$value = strtolower( trim( $value ) );

		return in_array( $value, self::all(), true ) ? $value : null;
	}
}
