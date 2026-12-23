<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Schedule\BusinessHours;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;

/** The week panel's read: working windows per local day and the bookings holding time in them. */
class BookingScheduleService {

	public const MAX_DAYS = 42;

	private BusinessHours $hours;


	private TimezoneService $tz;

	public function __construct( BusinessHours $hours, TimezoneService $tz ) {
		$this->hours = $hours;
		$this->tz    = $tz;
	}

	/** @return array{from: string, to: string, today: string, days: array<int, array{date: string, windows: string[][]}>, bookings: Booking[]} */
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
