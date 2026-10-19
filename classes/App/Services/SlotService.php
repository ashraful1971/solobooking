<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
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

	private TimezoneService $tz;

	public function __construct( TimezoneService $tz ) {
		$this->tz = $tz;
	}

	public function getMonthlySlots( object $bookingType, int $month, int $year ): array {
		$cacheKey = "sb_slots_{$bookingType->id}_{$year}_{$month}";
		$cached   = get_transient( $cacheKey );

		if ( $cached !== false ) {
			return $cached;
		}

		$booked = Booking::getBookedSlotsForMonth( $month, $year );
		$slots  = $this->buildGenerator( $bookingType, $month, $year, $booked )->generateMonthlySlots();

		set_transient( $cacheKey, $slots, 5 * MINUTE_IN_SECONDS );

		return $slots;
	}

	/**
	 * Drop every cached month of slots (across all booking types) — used after a
	 * schedule exception changes, which can affect any type's availability.
	 */
	public function flushCache(): void {
		global $wpdb;

		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- options table name, literal patterns
		$wpdb->query(
			"DELETE FROM {$wpdb->options} WHERE option_name LIKE '_transient_sb_slots_%' OR option_name LIKE '_transient_timeout_sb_slots_%'"
		);
	}

	/**
	 * Verify a requested slot is genuinely offered — correct hours, duration, an
	 * open (non-blocked) day, and within the notice/advance window. This is the
	 * server-side guard against crafted requests; it deliberately ignores existing
	 * bookings, since slot conflicts are resolved separately under the booking lock.
	 *
	 * @throws ValidationException
	 */
	public function assertBookable( object $bookingType, string $date, string $startTime ): void {
		$parsed = $this->tz->parseWallTime( $date, explode( '-', $startTime, 2 )[0] );

		if ( $parsed === null ) {
			throw new ValidationException( __( 'Invalid or unavailable time slot.', 'solo-booking' ) );
		}

		$month = (int) $parsed->format( 'n' );
		$year  = (int) $parsed->format( 'Y' );
		$slots = $this->buildGenerator( $bookingType, $month, $year, array() )->generateMonthlySlots();

		$offeredStarts = array_map(
			static function ( string $slot ): string {
				return explode( '-', $slot, 2 )[0];
			},
			$slots[ $date ] ?? array()
		);

		if ( ! in_array( $parsed->format( 'H:i:s' ), $offeredStarts, true ) ) {
			throw new ValidationException( __( 'The selected time is no longer available.', 'solo-booking' ) );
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

		// Per-service buffer wins; the global buffer_after option is the fallback.
		$buffer = (int) ( $bookingType->buffer_time ?? 0 );
		if ( $buffer <= 0 ) {
			$buffer = (int) ( Option::get( 'buffer_after' ) ?? 0 );
		}

		return new SlotGenerator(
			$availability,
			$customAvailability,
			(int) $bookingType->duration,
			$buffer,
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

		foreach ( ScheduleException::overlappingUtc( $rangeStart, $rangeEnd ) as $ex ) {
			foreach ( $this->tz->splitToLocalDays( $ex['start_utc'], $ex['end_utc'] ) as $date => $ranges ) {
				foreach ( $ranges as $range ) {
					if ( $ex['type'] === ExceptionType::OPEN ) {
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
