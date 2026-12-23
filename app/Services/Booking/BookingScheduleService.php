<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Schedule\BusinessHours;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;

/**
 * The week panel's read: working windows per local day and the bookings holding time in them.
 *
 * @since 1.0.0
 */
class BookingScheduleService {

	/**
	 * Most days in one request.
	 *
	 * @since 1.0.0
	 */
	public const MAX_DAYS = 42;

	/**
	 * Computes working hours.
	 *
	 * @since 1.0.0
	 * @var BusinessHours
	 */
	private BusinessHours $hours;


	/**
	 * Knows the business timezone.
	 *
	 * @since 1.0.0
	 * @var TimezoneService
	 */
	private TimezoneService $tz;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param BusinessHours   $hours Computes working hours.
	 * @param TimezoneService $tz    Knows the business timezone.
	 */
	public function __construct( BusinessHours $hours, TimezoneService $tz ) {
		$this->hours = $hours;
		$this->tz    = $tz;
	}

	/**
	 * Get the working hours and bookings of each day.
	 *
	 * @since 1.0.0
	 *
	 * @param Period $period Business-local days to cover.
	 * @return array{from: string, to: string, today: string, days: array<int, array{date: string, windows: string[][]}>, bookings: Booking[]}
	 */
	public function forPeriod( Period $period ): array {
		$days = [];
		foreach ( $this->hours->windowsFor( $period ) as $date => $windows ) {
			$days[] = [
				'date'    => $date,
				'windows' => array_map( static fn ( array $w ) => [ $w['start'], $w['end'] ], $windows ),
			];
		}

		$bookings = Booking::holdingSlot()
			->startingIn( $period )
			->with( 'bookingType' )
			->orderBy( 'start_utc', 'ASC' )
			->orderBy( 'id', 'ASC' )
			->get();

		return [
			'from'     => $period->startDate(),
			'to'       => $period->endDate(),
			'today'    => Period::preset( 'today', $this->tz )->startDate(),
			'days'     => $days,
			'bookings' => $bookings,
		];
	}
}
