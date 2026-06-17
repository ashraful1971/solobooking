<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Option;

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
			throw new ValidationException( 'Invalid or unavailable time slot.' );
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
			throw new ValidationException( 'The selected time is no longer available.' );
		}
	}

	private function buildGenerator( object $bookingType, int $month, int $year, array $booked ): SlotGenerator {
		$availability       = json_decode( Option::get( 'availability' ) ?? '', true ) ?? $this->defaultAvailability();
		$customAvailability = json_decode( Option::get( 'custom_availability' ) ?? '', true ) ?? array();

		return new SlotGenerator(
			$availability,
			$customAvailability,
			(int) $bookingType->duration,
			(int) ( Option::get( 'buffer_after' ) ?? 0 ),
			$month,
			$year,
			$booked,
			$this->tz,
			(int) ( Option::get( 'min_notice' ) ?? 1 ),
			(int) ( Option::get( 'max_advance' ) ?? 30 )
		);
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
