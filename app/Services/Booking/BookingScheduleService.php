<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Schedule\BusinessHours;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;

/** The week panel's read: working windows per local day and the bookings holding time in them. */
class BookingScheduleService {

	public const MAX_DAYS = 42;

	private BusinessHours $hours;

	private SlotService $slots;

	private TimezoneService $tz;

	public function __construct( BusinessHours $hours, SlotService $slots, TimezoneService $tz ) {
		$this->hours = $hours;
		$this->slots = $slots;
		$this->tz    = $tz;
	}

	/** @return array{from: string, to: string, today: string, days: array<int, array{date: string, windows: string[][]}>, bookings: array<int, array<string, mixed>>} */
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
			'bookings' => array_map( [ $this, 'entry' ], $bookings ),
		];
	}

	private function entry( Booking $booking ): array {
		$utc  = new DateTimeZone( 'UTC' );
		$type = $booking->bookingType;

		return [
			'id'               => $booking->id,
			'name'             => $booking->name,
			'status'           => $booking->status,
			'service'          => $type ? $type->name : null,
			'start_local'      => $booking->start_local,
			'end_local'        => $booking->end_local,
			'duration_minutes' => intdiv(
				( new DateTimeImmutable( $booking->end_utc, $utc ) )->getTimestamp() - ( new DateTimeImmutable( $booking->start_utc, $utc ) )->getTimestamp(),
				60
			),
			'buffer_minutes'   => $type ? $this->slots->bufferMinutes( $type ) : $this->slots->defaultBufferMinutes(),
		];
	}
}
