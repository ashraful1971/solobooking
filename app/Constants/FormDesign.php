<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

final class FormDesign {

	const COAST    = 'coast';
	const BLOOM    = 'bloom';
	const TEMPO    = 'tempo';
	const FALLBACK = self::COAST;

	/** @return string[] */
	public static function all(): array {
		return array( self::COAST, self::BLOOM, self::TEMPO );
	}

	/**
	 * @param mixed $value
	 */
	public static function sanitize( $value ): ?string {
		if ( ! is_string( $value ) ) {
			return null;
		}

		$value = strtolower( trim( $value ) );

		return in_array( $value, self::all(), true ) ? $value : null;
	}
}
