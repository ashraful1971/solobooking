<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Schedule;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Constants\ExceptionSource;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\ScheduleException;

/**
 * Keeps the calendar right when the business moves to another timezone. What has ended keeps the times
 * it had.
 *
 * @since 1.0.0
 */
class TimezoneChange {

	/**
	 * How the database stores a time.
	 *
	 * @since 1.0.0
	 */
	private const FORMAT = 'Y-m-d H:i:s';

	/**
	 * Move bookings and time off to the new timezone. Runs inside the booking lock.
	 *
	 * @since 1.0.0
	 *
	 * @param DateTimeZone $from Timezone until now.
	 * @param DateTimeZone $to   New timezone.
	 * @return void
	 */
	public function apply( DateTimeZone $from, DateTimeZone $to ): void {
		$now = gmdate( self::FORMAT );

		$this->moveBookings( $to, $now );
		$this->moveTimeOff( $from, $to, $now );
	}

	/**
	 * A client was promised a moment, so the moment stays and the local time changes.
	 *
	 * @since 1.0.0
	 *
	 * @param DateTimeZone $to  New timezone.
	 * @param string       $now UTC time.
	 * @return void
	 */
	private function moveBookings( DateTimeZone $to, string $now ): void {
		$utc = new DateTimeZone( 'UTC' );

		foreach ( Booking::query()->where( 'end_utc', '>', $now )->get() as $booking ) {
			$booking->update(
				[
					'start_local' => $this->convert( $booking->start_utc, $utc, $to ),
					'end_local'   => $this->convert( $booking->end_utc, $utc, $to ),
					'business_tz' => $to->getName(),
				]
			);
		}
	}

	/**
	 * A day off is about the date on the calendar, so date and hours stay and the moment changes.
	 *
	 * @since 1.0.0
	 *
	 * @param DateTimeZone $from Timezone until now.
	 * @param DateTimeZone $to   New timezone.
	 * @param string       $now  UTC time.
	 * @return void
	 */
	private function moveTimeOff( DateTimeZone $from, DateTimeZone $to, string $now ): void {
		$utc        = new DateTimeZone( 'UTC' );
		$exceptions = ScheduleException::query()->where( 'source', ExceptionSource::MANUAL )->where( 'end_utc', '>', $now )->get();

		foreach ( $exceptions as $exception ) {
			// An hour that the new timezone skips in spring becomes the next one that exists.
			$exception->update(
				[
					'start_utc' => $this->convert( $this->convert( $exception->start_utc, $utc, $from ), $to, $utc ),
					'end_utc'   => $this->convert( $this->convert( $exception->end_utc, $utc, $from ), $to, $utc ),
				]
			);
		}
	}

	/**
	 * Read a time in one timezone and write it in another.
	 *
	 * @since 1.0.0
	 *
	 * @param string       $time Time as the database stores it.
	 * @param DateTimeZone $from Timezone it is in.
	 * @param DateTimeZone $to   Timezone wanted.
	 * @return string
	 */
	private function convert( string $time, DateTimeZone $from, DateTimeZone $to ): string {
		return ( new DateTimeImmutable( $time, $from ) )->setTimezone( $to )->format( self::FORMAT );
	}
}
