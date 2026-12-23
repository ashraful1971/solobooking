<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models\Concerns;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Models\BookingType;

/**
 * Finds out which times are already taken.
 *
 * @since 1.0.0
 */
trait ChecksAvailability {

	/**
	 * Booked time ranges of a calendar month, grouped by local date:
	 * ['Y-m-d' => [['H:i:s', 'H:i:s', buffer_minutes], ...]], where buffer_minutes is
	 * the booking type's own buffer (0 when it has none). $excludeId leaves one booking out
	 * (the one being edited).
	 *
	 * @since 1.0.0
	 *
	 * @param int      $month     Month, 1-12.
	 * @param int      $year      Four-digit year.
	 * @param int|null $excludeId Booking to ignore, e.g. the one being moved.
	 * @return array
	 */
	public static function getBookedSlotsForMonth( int $month, int $year, ?int $excludeId = null ): array {
		$firstDay = sprintf( '%04d-%02d-01 00:00:00', $year, $month );
		$lastDay  = sprintf( '%04d-%02d-%02d 23:59:59', $year, $month, (int) ( new DateTimeImmutable( $firstDay ) )->format( 't' ) );

		$byDate   = [];
		$bookings = static::holdingSlot()
			->with( 'bookingType' )
			->whereBetween( 'start_local', $firstDay, $lastDay )
			->when( null !== $excludeId, static fn ( $q ) => $q->where( 'id', '!=', $excludeId ) )
			->get();

		foreach ( $bookings as $booking ) {
			$byDate[ substr( $booking->start_local, 0, 10 ) ][] = [
				substr( $booking->start_local, 11 ),
				substr( $booking->end_local, 11 ),
				$booking->ownBufferMinutes(),
			];
		}

		return $byDate;
	}

	/**
	 * Check whether a time window collides with any approved/pending booking.
	 *
	 * Every booking holds its type's buffer (or $defaultBuffer when the type has none)
	 * after its end, and the proposed window holds $bufferMinutes after its own end, so
	 * two bookings collide when [start, end + buffer) ranges overlap.
	 *
	 * @since 1.0.0
	 *
	 * @param DateTimeImmutable $start         Start of the proposed slot (any timezone; converted to UTC internally).
	 * @param DateTimeImmutable $end           End of the proposed slot.
	 * @param int|null          $excludeId     Booking ID to exclude (used when updating an existing booking).
	 * @param int               $bufferMinutes Buffer the proposed booking keeps after its end.
	 * @param int               $defaultBuffer Buffer for existing bookings whose type has none.
	 * @return bool
	 */
	public static function isBooked( DateTimeImmutable $start, DateTimeImmutable $end, ?int $excludeId = null, int $bufferMinutes = 0, int $defaultBuffer = 0 ): bool {
		$utc           = new DateTimeZone( 'UTC' );
		$startUtc      = $start->setTimezone( $utc );
		$endUtc        = $end->setTimezone( $utc )->modify( '+' . max( 0, $bufferMinutes ) . ' minutes' );
		$defaultBuffer = max( 0, $defaultBuffer );
		$widestBuffer  = max( $defaultBuffer, (int) BookingType::query()->max( 'buffer_time' ) );

		// A booking can only reach the proposed start through its buffer if it ended
		// no more than the widest buffer in use before it; the exact check follows in PHP.
		$candidates = static::holdingSlot()
			->with( 'bookingType' )
			->where( 'start_utc', '<', $endUtc->format( 'Y-m-d H:i:s' ) )
			->where( 'end_utc', '>', $startUtc->modify( "-{$widestBuffer} minutes" )->format( 'Y-m-d H:i:s' ) );

		if ( null !== $excludeId ) {
			$candidates->where( 'id', '!=', $excludeId );
		}

		foreach ( $candidates->get() as $booking ) {
			$buffer    = $booking->ownBufferMinutes() > 0 ? $booking->ownBufferMinutes() : $defaultBuffer;
			$heldUntil = ( new DateTimeImmutable( $booking->end_utc, $utc ) )->modify( "+{$buffer} minutes" );

			if ( $heldUntil > $startUtc ) {
				return true;
			}
		}

		return false;
	}
}
