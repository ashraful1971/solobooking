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

	/**
	 * Terminal states — no further transitions. APPROVED is deliberately not
	 * terminal: a confirmed appointment can still be cancelled by the owner.
	 */
	public static function isTerminal( string $status ): bool {
		return in_array( $status, array( self::REJECTED, self::CANCELLED, self::EXPIRED ), true );
	}
}
