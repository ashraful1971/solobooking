<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Exceptions\SlotUnavailableException;
use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\Enums\ExceptionType;

/**
 * Owns availability/slot generation: building the configured SlotGenerator,
 * serving (and caching) a month of slots for the booking form, and verifying
 * server-side that a requested slot is actually one the business offers.
 */
class SlotService {

	private const CACHE_VERSION_OPTION = 'sb_slots_version';

	private TimezoneService $tz;

	public function __construct( TimezoneService $tz ) {
		$this->tz = $tz;
	}

	/** A month of offered slots; $excludeBookingId (admin edits) frees that booking's own time. */
	public function getMonthlySlots( object $bookingType, int $month, int $year, ?int $excludeBookingId = null ): array {
		$cacheKey = sprintf( 'sb_slots_%s_%d_%d_%d', $this->cacheVersion(), $bookingType->id, $year, $month )
			. ( null === $excludeBookingId ? '' : '_x' . $excludeBookingId );
		$cached   = get_transient( $cacheKey );

		if ( $cached !== false ) {
			return $cached;
		}

		$booked = $this->bookedRanges( $this->bufferMinutes( $bookingType ), $month, $year, $excludeBookingId );
		$slots  = $this->buildGenerator( $bookingType, $month, $year, $booked )->generateMonthlySlots();

		set_transient( $cacheKey, $slots, 5 * MINUTE_IN_SECONDS );

		return $slots;
	}

	/**
	 * The first local date after $afterDate with at least one open slot, walking months while
	 * they start inside the booking window (today + max_advance days); null when none is left.
	 */
	public function nextAvailableDate( object $bookingType, string $afterDate, ?int $excludeBookingId = null ): ?string {
		$tz     = $this->tz->getBusinessTimezone();
		$limit  = ( new DateTimeImmutable( 'now', $tz ) )
			->modify( '+' . max( 0, (int) ( Option::get( 'max_advance' ) ?? 30 ) ) . ' days' )
			->format( 'Y-m-d' );
		$cursor = new DateTimeImmutable( substr( $afterDate, 0, 7 ) . '-01', $tz );

		while ( $cursor->format( 'Y-m-d' ) <= $limit ) {
			$slots = $this->getMonthlySlots( $bookingType, (int) $cursor->format( 'n' ), (int) $cursor->format( 'Y' ), $excludeBookingId );
			ksort( $slots );

			foreach ( $slots as $date => $times ) {
				if ( $date > $afterDate && ! empty( $times ) ) {
					return (string) $date;
				}
			}

			$cursor = $cursor->modify( '+1 month' );
		}

		return null;
	}

	/**
	 * Invalidate every cached month of slots, for every booking type. Anything that
	 * can change what is offered (bookings, their status, schedule exceptions,
	 * availability options, booking types) calls this one method; stale entries
	 * are simply never read again and expire on their own.
	 */
	public function flushCache(): void {
		update_option( self::CACHE_VERSION_OPTION, (int) ( microtime( true ) * 1000000 ) );
	}

	/**
	 * Minutes to keep free after a booking of this type: the per-service buffer,
	 * falling back to the global buffer_after option.
	 */
	public function bufferMinutes( object $bookingType ): int {
		$buffer = (int) ( $bookingType->buffer_time ?? 0 );

		return $buffer > 0 ? $buffer : $this->defaultBufferMinutes();
	}

	public function defaultBufferMinutes(): int {
		return max( 0, (int) ( Option::get( 'buffer_after' ) ?? 0 ) );
	}

	private function cacheVersion(): int {
		return (int) get_option( self::CACHE_VERSION_OPTION, 1 );
	}

	/**
	 * Existing bookings as the time ranges they make unavailable to a new slot with
	 * $leadBuffer trailing minutes: each booking holds its own buffer after it, and a
	 * new slot's own buffer must not run into the next booking either.
	 */
	private function bookedRanges( int $leadBuffer, int $month, int $year, ?int $excludeBookingId ): array {
		$ranges = array();

		foreach ( Booking::getBookedSlotsForMonth( $month, $year, $excludeBookingId ) as $date => $bookings ) {
			foreach ( $bookings as [$start, $end, $ownBuffer] ) {
				$ranges[ $date ][] = array(
					self::shiftTime( $start, -$leadBuffer ),
					self::shiftTime( $end, $ownBuffer > 0 ? $ownBuffer : $this->defaultBufferMinutes() ),
				);
			}
		}

		return $ranges;
	}

	/** Shift an "H:i:s" time by minutes, clamped to the day ("24:00:00" is end of day). */
	private static function shiftTime( string $time, int $minutes ): string {
		[$h, $m] = array_map( 'intval', explode( ':', $time ) );
		$total   = max( 0, min( 1440, $h * 60 + $m + $minutes ) );

		return sprintf( '%02d:%02d:00', intdiv( $total, 60 ), $total % 60 );
	}

	/**
	 * Verify a requested slot is genuinely offered — correct hours, duration, an
	 * open (non-blocked) day, and within the notice/advance window. This is the
	 * server-side guard against crafted requests; it deliberately ignores existing
	 * bookings, since slot conflicts are resolved separately under the booking lock.
	 *
	 * @throws ValidationException
	 */
	public function assertBookable( object $bookingType, string $date, string $startTime, ?int $excludeBookingId = null ): void {
		$parsed = $this->tz->parseWallTime( $date, explode( '-', $startTime, 2 )[0] );

		if ( $parsed === null ) {
			throw new ValidationException( esc_html__( 'Invalid or unavailable time slot.', 'solo-booking' ) );
		}

		$month = (int) $parsed->format( 'n' );
		$year  = (int) $parsed->format( 'Y' );
		// A reschedule checks against the other bookings too, as the admin picker offers them.
		$booked = null === $excludeBookingId ? array() : $this->bookedRanges( $this->bufferMinutes( $bookingType ), $month, $year, $excludeBookingId );
		$slots  = $this->buildGenerator( $bookingType, $month, $year, $booked )->generateMonthlySlots();

		$offeredStarts = array_map(
			static function ( string $slot ): string {
				return explode( '-', $slot, 2 )[0];
			},
			$slots[ $date ] ?? array()
		);

		if ( ! in_array( $parsed->format( 'H:i:s' ), $offeredStarts, true ) ) {
			throw new SlotUnavailableException( esc_html__( 'The selected time is no longer available.', 'solo-booking' ), null === $excludeBookingId ? 422 : 409 ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- status code.
		}
	}

	private function buildGenerator( object $bookingType, int $month, int $year, array $booked ): SlotGenerator {
		$availability = json_decode( Option::get( 'availability' ) ?? '', true ) ?? $this->defaultAvailability();

		[$customAvailability, $blockBusy] = $this->loadExceptions( $month, $year );

		// Blocks (time-off / busy) are always subtracted, alongside any bookings.
		foreach ( $blockBusy as $date => $ranges ) {
			foreach ( $ranges as $range ) {
				$booked[ $date ][] = $range;
			}
		}

		return new SlotGenerator(
			$availability,
			$customAvailability,
			(int) $bookingType->duration,
			$this->bufferMinutes( $bookingType ),
			$month,
			$year,
			$booked,
			$this->tz,
			(int) ( Option::get( 'min_notice' ) ?? 1 ),
			(int) ( Option::get( 'max_advance' ) ?? 30 )
		);
	}

	/**
	 * Load schedule exceptions for the month and project them onto the local grid:
	 * 'open' rows become custom-hours overrides, 'block' rows become busy ranges.
	 *
	 * @return array{0: array, 1: array} [customAvailability, blockBusyByDate]
	 */
	private function loadExceptions( int $month, int $year ): array {
		$tz         = $this->tz->getBusinessTimezone();
		$utc        = new DateTimeZone( 'UTC' );
		$monthStart = new DateTimeImmutable( sprintf( '%04d-%02d-01 00:00:00', $year, $month ), $tz );
		$rangeStart = $monthStart->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
		$rangeEnd   = $monthStart->modify( '+1 month' )->setTimezone( $utc )->format( 'Y-m-d H:i:s' );

		$openByDate = array();
		$blocks     = array();

		foreach ( ScheduleException::overlapping( $rangeStart, $rangeEnd )->get() as $ex ) {
			foreach ( $this->tz->splitToLocalDays( $ex->start_utc, $ex->end_utc ) as $date => $ranges ) {
				foreach ( $ranges as $range ) {
					if ( $ex->type === ExceptionType::OPEN ) {
						$openByDate[ $date ][] = array(
							'start' => $range[0],
							'end'   => $range[1],
						);
					} else {
						$blocks[ $date ][] = $range;
					}
				}
			}
		}

		$customAvailability = array();
		foreach ( $openByDate as $date => $slots ) {
			$customAvailability[] = array(
				'date'   => $date,
				'status' => true,
				'slots'  => $slots,
			);
		}

		return array( $customAvailability, $blocks );
	}

	private function defaultAvailability(): array {
		return array_fill_keys(
			array( 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ),
			array(
				array(
					'start' => '09:00:00',
					'end'   => '21:00:00',
				),
			)
		);
	}
}
