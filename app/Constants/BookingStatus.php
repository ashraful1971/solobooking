<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

final class BookingStatus {

	const PENDING   = 'pending';
	const APPROVED  = 'approved';
	const REJECTED  = 'rejected';
	const CANCELLED = 'cancelled';
	const EXPIRED   = 'expired';

	/** Every status. */
	const ALL = [ self::PENDING, self::APPROVED, self::REJECTED, self::CANCELLED, self::EXPIRED ];

	/** Statuses whose booking keeps its time slot. */
	const HOLDING_SLOT = [ self::APPROVED, self::PENDING ];

	public static function label( string $status ): string {
		$labels = [
			self::PENDING   => __( 'Pending', 'solo-booking' ),
			self::APPROVED  => __( 'Confirmed', 'solo-booking' ),
			self::REJECTED  => __( 'Rejected', 'solo-booking' ),
			self::CANCELLED => __( 'Cancelled', 'solo-booking' ),
			self::EXPIRED   => __( 'Expired', 'solo-booking' ),
		];

		return $labels[ $status ] ?? ucfirst( $status );
	}

	public static function holdsSlot( string $status ): bool {
		return in_array( $status, self::HOLDING_SLOT, true );
	}

	/**
	 * Terminal states — no further transitions. APPROVED is deliberately not
	 * terminal: a confirmed appointment can still be cancelled by the owner.
	 */
	public static function isTerminal( string $status ): bool {
		return in_array( $status, [ self::REJECTED, self::CANCELLED, self::EXPIRED ], true );
	}
}
