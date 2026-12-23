<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

final class DepositType {

	const FIXED   = 'fixed';
	const PERCENT = 'percent';

	public static function isValid( string $type ): bool {
		return in_array( $type, array( self::FIXED, self::PERCENT ), true );
	}
}
