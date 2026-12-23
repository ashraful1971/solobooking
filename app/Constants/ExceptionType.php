<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

final class ExceptionType {

	const BLOCK = 'block';
	const OPEN  = 'open';

	public static function isValid( string $type ): bool {
		return in_array( $type, array( self::BLOCK, self::OPEN ), true );
	}
}
