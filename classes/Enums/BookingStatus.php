<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Enums;

defined( 'ABSPATH' ) || exit;

final class BookingStatus {

	const PENDING   = 'pending';
	const APPROVED  = 'approved';
	const REJECTED  = 'rejected';
	const CANCELLED = 'cancelled';
	const EXPIRED   = 'expired';

	public static function isFinal( string $status ): bool {
		return in_array( $status, array( self::APPROVED, self::REJECTED, self::CANCELLED, self::EXPIRED ), true );
	}
}
