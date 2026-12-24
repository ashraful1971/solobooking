<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * States of a booking.
 *
 * @since 1.0.0
 */
final class BookingStatus {

	/**
	 * Waiting for a card payment or the owner.
	 *
	 * @since 1.0.0
	 */
	const PENDING = 'pending';

	/**
	 * Confirmed.
	 *
	 * @since 1.0.0
	 */
	const APPROVED = 'approved';

	/**
	 * Turned down by the owner.
	 *
	 * @since 1.0.0
	 */
	const REJECTED = 'rejected';

	/**
	 * Called off by the owner or the client.
	 *
	 * @since 1.0.0
	 */
	const CANCELLED = 'cancelled';

	/**
	 * Card checkout that was not finished in time.
	 *
	 * @since 1.0.0
	 */
	const EXPIRED = 'expired';

	/**
	 * Every status.
	 *
	 * @since 1.0.0
	 */
	const ALL = [ self::PENDING, self::APPROVED, self::REJECTED, self::CANCELLED, self::EXPIRED ];

	/**
	 * Statuses whose booking keeps its time slot.
	 *
	 * @since 1.0.0
	 */
	const HOLDING_SLOT = [ self::APPROVED, self::PENDING ];

	/**
	 * Get the translated name of a status.
	 *
	 * @since 1.0.0
	 *
	 * @param string $status One of the constants above.
	 * @return string
	 */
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

	/**
	 * Check whether a booking with this status keeps its time taken.
	 *
	 * @since 1.0.0
	 *
	 * @param string $status One of the constants above.
	 * @return bool
	 */
	public static function holdsSlot( string $status ): bool {
		return in_array( $status, self::HOLDING_SLOT, true );
	}

	/**
	 * Terminal states — no further transitions. APPROVED is deliberately not
	 * terminal: a confirmed appointment can still be cancelled by the owner.
	 *
	 * @since 1.0.0
	 *
	 * @param string $status One of the constants above.
	 * @return bool
	 */
	public static function isTerminal( string $status ): bool {
		return in_array( $status, [ self::REJECTED, self::CANCELLED, self::EXPIRED ], true );
	}
}
