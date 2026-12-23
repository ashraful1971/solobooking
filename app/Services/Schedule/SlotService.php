<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Schedule;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\DTOs\TimeSlot;
use Techimium\SoloBooking\App\Exceptions\SlotUnavailableException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Exceptions\ModelNotFoundException;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * Owns availability/slot generation: building the configured SlotGenerator,
 * serving (and caching) a month of slots for the booking form, and verifying
 * server-side that a requested slot is actually one the business offers.
 *
 * @since 1.0.0
 */
class SlotService {

	/**
	 * Option holding the version that cached months belong to.
	 *
	 * @since 1.0.0
	 */
	private const CACHE_VERSION_OPTION = 'sb_slots_version';

	/**
	 * Knows the business timezone.
	 *
	 * @since 1.0.0
	 * @var TimezoneService
	 */
	private TimezoneService $tz;

	/**
	 * Computes working hours.
	 *
	 * @since 1.0.0
	 * @var BusinessHours
	 */
	private BusinessHours $hours;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param TimezoneService $tz    Knows the business timezone.
	 * @param BusinessHours   $hours Computes working hours.
	 */
	public function __construct( TimezoneService $tz, BusinessHours $hours ) {
		$this->tz    = $tz;
		$this->hours = $hours;
	}

	/**
	 * Get a month of offered times for a service picked by id.
	 *
	 * @since 1.0.0
	 *
	 * @param int         $bookingTypeId    The service.
	 * @param string|null $month            Month as Y-m (brought into range), or null for the current one.
	 * @param int|null    $excludeBookingId Booking whose own time counts as free.
	 * @return array<string,string[]> Date => slots.
	 * @throws ModelNotFoundException When the service does not exist.
	 */
	public function month( int $bookingTypeId, ?string $month = null, ?int $excludeBookingId = null ): array {
		$bookingType = $this->findService( $bookingTypeId );

		[ $year, $number ] = array_map( 'intval', explode( '-', $month ?? $this->currentMonth() ) );

		return $this->getMonthlySlots( $bookingType, max( 1, min( 12, $number ) ), max( 2020, min( 2100, $year ) ), $excludeBookingId );
	}

	/**
	 * Get the next day with an open time for a service picked by id.
	 *
	 * @since 1.0.0
	 *
	 * @param int      $bookingTypeId    The service.
	 * @param string   $afterDate        Day to search from, not included, Y-m-d.
	 * @param int|null $excludeBookingId Booking whose own time counts as free.
	 * @return string|null Y-m-d, or null when nothing is open.
	 * @throws ModelNotFoundException When the service does not exist.
	 */
	public function nextDate( int $bookingTypeId, string $afterDate, ?int $excludeBookingId = null ): ?string {
		return $this->nextAvailableDate( $this->findService( $bookingTypeId ), $afterDate, $excludeBookingId );
	}

	/**
	 * Get the current business-local month.
	 *
	 * @since 1.0.0
	 *
	 * @return string Y-m.
	 */
	public function currentMonth(): string {
		return ( new DateTimeImmutable( 'now', $this->tz->getBusinessTimezone() ) )->format( 'Y-m' );
	}

	/**
	 * Get the service times are asked for.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Service id.
	 * @return BookingType
	 * @throws ModelNotFoundException When it does not exist.
	 */
	private function findService( int $id ): BookingType {
		$bookingType = BookingType::find( $id );

		if ( null === $bookingType ) {
			throw new ModelNotFoundException( esc_html__( 'Unknown service.', 'solo-booking' ) );
		}

		return $bookingType;
	}

	/**
	 * A month of offered slots; $excludeBookingId (admin edits) frees that booking's own time.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingType $bookingType      The service.
	 * @param int         $month            Month, 1-12.
	 * @param int         $year             Four-digit year.
	 * @param int|null    $excludeBookingId Booking to ignore, e.g. the one being moved.
	 * @return array
	 */
	public function getMonthlySlots( BookingType $bookingType, int $month, int $year, ?int $excludeBookingId = null ): array {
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
	 *
	 * @since 1.0.0
	 *
	 * @param BookingType $bookingType      The service.
	 * @param string      $afterDate        Date to start looking after, Y-m-d.
	 * @param int|null    $excludeBookingId Booking to ignore, e.g. the one being moved.
	 * @return string|null
	 */
	public function nextAvailableDate( BookingType $bookingType, string $afterDate, ?int $excludeBookingId = null ): ?string {
		$tz     = $this->tz->getBusinessTimezone();
		$limit  = ( new DateTimeImmutable( 'now', $tz ) )
			->modify( '+' . max( 0, (int) ( Option::get( OptionName::MAX_ADVANCE ) ?? 30 ) ) . ' days' )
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
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function flushCache(): void {
		update_option( self::CACHE_VERSION_OPTION, (int) ( microtime( true ) * 1000000 ) );
	}

	/**
	 * Minutes to keep free after a booking of this type: the per-service buffer,
	 * falling back to the global buffer_after option.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingType $bookingType The service.
	 * @return int
	 */
	public function bufferMinutes( BookingType $bookingType ): int {
		$buffer = (int) ( $bookingType->buffer_time ?? 0 );

		return $buffer > 0 ? $buffer : $this->defaultBufferMinutes();
	}

	/**
	 * Get the buffer used by services without their own.
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	public function defaultBufferMinutes(): int {
		return max( 0, (int) ( Option::get( OptionName::BUFFER_AFTER ) ?? 0 ) );
	}

	/**
	 * Get the version cached months must have.
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	private function cacheVersion(): int {
		return (int) get_option( self::CACHE_VERSION_OPTION, 1 );
	}

	/**
	 * Existing bookings as the time ranges they make unavailable to a new slot with
	 * $leadBuffer trailing minutes: each booking holds its own buffer after it, and a
	 * new slot's own buffer must not run into the next booking either.
	 *
	 * @since 1.0.0
	 *
	 * @param int      $leadBuffer       Minutes to keep free before each booking.
	 * @param int      $month            Month, 1-12.
	 * @param int      $year             Four-digit year.
	 * @param int|null $excludeBookingId Booking to ignore, e.g. the one being moved.
	 * @return array
	 */
	private function bookedRanges( int $leadBuffer, int $month, int $year, ?int $excludeBookingId ): array {
		$ranges = [];

		foreach ( Booking::getBookedSlotsForMonth( $month, $year, $excludeBookingId ) as $date => $bookings ) {
			foreach ( $bookings as [$start, $end, $ownBuffer] ) {
				$ranges[ $date ][] = [
					self::shiftTime( $start, -$leadBuffer ),
					self::shiftTime( $end, $ownBuffer > 0 ? $ownBuffer : $this->defaultBufferMinutes() ),
				];
			}
		}

		return $ranges;
	}

	/**
	 * Shift an "H:i:s" time by minutes, clamped to the day ("24:00:00" is end of day).
	 *
	 * @since 1.0.0
	 *
	 * @param string $time    Time of day, H:i or H:i:s.
	 * @param int    $minutes Minutes to add; negative to go back.
	 * @return string
	 */
	private static function shiftTime( string $time, int $minutes ): string {
		[$h, $m] = array_map( 'intval', explode( ':', $time ) );
		$total   = max( 0, min( 1440, $h * 60 + $m + $minutes ) );

		return sprintf( '%02d:%02d:00', intdiv( $total, 60 ), $total % 60 );
	}

	/**
	 * Turn a requested date and start time into the appointment's exact time. The end comes from the
	 * service's duration, never from the client.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingType $bookingType The service.
	 * @param string      $date        Business-local date, Y-m-d.
	 * @param string      $startTime   Start as H:i, H:i:s or a slot range.
	 * @return TimeSlot
	 * @throws ValidationException When that time does not exist, e.g. in a spring-forward gap.
	 */
	public function resolve( BookingType $bookingType, string $date, string $startTime ): TimeSlot {
		$time  = explode( '-', $startTime, 2 )[0];
		$start = $this->tz->parseWallTime( $date, 5 === strlen( $time ) ? $time . ':00' : $time );

		if ( null === $start ) {
			throw new ValidationException( esc_html__( 'Invalid or unavailable time slot.', 'solo-booking' ) );
		}

		return new TimeSlot( $start, $start->modify( "+{$bookingType->duration} minute" ) );
	}

	/**
	 * Check that the business offers this time: its hours, an open day, and the notice and advance
	 * limits. Other bookings count only when moving one; a new booking's conflicts are settled by
	 * SlotGuard, under the lock.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingType $bookingType      The service.
	 * @param TimeSlot    $slot             The time.
	 * @param int|null    $excludeBookingId Booking being moved.
	 * @return void
	 * @throws SlotUnavailableException When the time is not offered.
	 */
	public function assertBookable( BookingType $bookingType, TimeSlot $slot, ?int $excludeBookingId = null ): void {
		$month  = (int) $slot->start->format( 'n' );
		$year   = (int) $slot->start->format( 'Y' );
		$booked = null === $excludeBookingId ? [] : $this->bookedRanges( $this->bufferMinutes( $bookingType ), $month, $year, $excludeBookingId );
		$slots  = $this->buildGenerator( $bookingType, $month, $year, $booked )->generateMonthlySlots();

		$offeredStarts = array_map(
			static fn ( string $offered ) => explode( '-', $offered, 2 )[0],
			$slots[ $slot->start->format( 'Y-m-d' ) ] ?? []
		);

		if ( ! in_array( $slot->start->format( 'H:i:s' ), $offeredStarts, true ) ) {
			throw new SlotUnavailableException( esc_html__( 'The selected time is no longer available.', 'solo-booking' ), null === $excludeBookingId ? Response::UNPROCESSABLE_ENTITY : Response::CONFLICT ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- status code.
		}
	}

	/**
	 * Set up the generator with the owner's rules.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingType $bookingType The service.
	 * @param int         $month       Month, 1-12.
	 * @param int         $year        Four-digit year.
	 * @param array       $booked      Taken ranges: date => list.
	 * @return SlotGenerator
	 */
	private function buildGenerator( BookingType $bookingType, int $month, int $year, array $booked ): SlotGenerator {
		$first   = sprintf( '%04d-%02d-01', $year, $month );
		$period  = Period::between( $first, gmdate( 'Y-m-t', (int) strtotime( $first . ' UTC' ) ), $this->tz );
		$sources = $this->hours->sources( $period );

		$customAvailability = [];
		foreach ( $sources['open'] as $date => $spans ) {
			$customAvailability[] = [
				'date'   => $date,
				'status' => true,
				'slots'  => array_map(
					static fn ( array $span ) => [
						'start' => $span[0],
						'end'   => $span[1],
					],
					$spans
				),
			];
		}

		// Time off is busy time, like bookings: the slot grid stays anchored to the hours' start.
		foreach ( $sources['blocked'] as $date => $spans ) {
			foreach ( $spans as $span ) {
				$booked[ $date ][] = $span;
			}
		}

		return new SlotGenerator(
			$sources['weekly'],
			$customAvailability,
			(int) $bookingType->duration,
			$this->bufferMinutes( $bookingType ),
			$month,
			$year,
			$booked,
			$this->tz,
			(int) ( Option::get( OptionName::MIN_NOTICE ) ?? 1 ),
			(int) ( Option::get( OptionName::MAX_ADVANCE ) ?? 30 )
		);
	}
}
