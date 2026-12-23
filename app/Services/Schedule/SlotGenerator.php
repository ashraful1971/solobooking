<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Schedule;

defined( 'ABSPATH' ) || exit;

use DateInterval;
use DatePeriod;
use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\Core\Support\WallClock;

/**
 * Lists the free start times of a month. Works on its input alone, without the database.
 *
 * @since 1.0.0
 */
class SlotGenerator {

	/**
	 * Weekly hours: weekday => ranges.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	private array $availability;

	/**
	 * Hours that replace the weekly ones: date => ranges.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	private array $customAvailability;

	/**
	 * Length of an appointment, in minutes.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	private int $duration;

	/**
	 * Minutes kept free after an appointment.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	private int $buffer;

	/**
	 * Month, 1-12.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	private int $month;

	/**
	 * Four-digit year.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	private int $year;

	/**
	 * Taken ranges: date => list.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	private array $bookedSlots;

	/**
	 * Converts between business and UTC time.
	 *
	 * @since 1.0.0
	 * @var TimezoneService
	 */
	private TimezoneService $tz;

	/**
	 * Hours of notice needed.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	private int $minNotice;

	/**
	 * Days ahead that can be booked.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	private int $maxAdvance;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param array                $availability       Weekly hours: weekday => ranges.
	 * @param array                $customAvailability Hours that replace the weekly ones: date => ranges.
	 * @param int                  $duration           Length of an appointment, in minutes.
	 * @param int                  $buffer             Minutes kept free after an appointment.
	 * @param int                  $month              Month, 1-12.
	 * @param int                  $year               Four-digit year.
	 * @param array                $bookedSlots        Taken ranges: date => list.
	 * @param TimezoneService|null $tz                 Knows the business timezone.
	 * @param int                  $minNotice          Hours of notice needed.
	 * @param int                  $maxAdvance         Days ahead that can be booked.
	 */
	public function __construct(
		array $availability,
		array $customAvailability,
		int $duration,
		int $buffer,
		int $month,
		int $year,
		array $bookedSlots = [],
		?TimezoneService $tz = null,
		int $minNotice = 1,
		int $maxAdvance = 30
	) {
		$this->availability       = $availability;
		$this->customAvailability = $customAvailability;
		$this->duration           = $duration;
		$this->buffer             = $buffer;
		$this->month              = $month;
		$this->year               = $year;
		$this->bookedSlots        = $bookedSlots;
		$this->tz                 = $tz ?? new TimezoneService();
		$this->minNotice          = max( 0, $minNotice );
		$this->maxAdvance         = max( 1, $maxAdvance );
	}

	/**
	 * List the free times of each day.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function generateMonthlySlots(): array {
		$businessTz = $this->tz->getBusinessTimezone();
		$startDate  = new DateTimeImmutable( sprintf( '%04d-%02d-01', $this->year, $this->month ), $businessTz );
		$lastDay    = (int) $startDate->format( 't' );
		$endDate    = new DateTimeImmutable( sprintf( '%04d-%02d-%02d', $this->year, $this->month, $lastDay ), $businessTz );
		$now        = new DateTimeImmutable( 'now', $businessTz );
		$cutoff     = $now->modify( "+{$this->maxAdvance} days" );

		$period = new DatePeriod( $startDate, new DateInterval( 'P1D' ), $endDate->modify( '+1 day' ) );
		$dates  = [];

		foreach ( $period as $date ) {
			if ( $date > $cutoff ) {
				break;
			}

			$key     = $date->format( 'Y-m-d' );
			$dayName = strtolower( $date->format( 'l' ) );
			$ranges  = $this->availability[ $dayName ] ?? [];

			$override = null;
			foreach ( $this->customAvailability as $item ) {
				if ( $item['date'] === $key ) {
					$override = $item;
					break;
				}
			}

			if ( $override !== null ) {
				if ( $override['status'] === true ) {
					$dates[ $key ] = $this->generateDailySlots( $date, $override['slots'], $businessTz );
				}
			} elseif ( ! empty( $ranges ) ) {
				$dates[ $key ] = $this->generateDailySlots( $date, $ranges, $businessTz );
			}
		}

		return $dates;
	}

	/**
	 * Slots are stepped by wall-clock minutes (how the business thinks about its
	 * schedule). Each candidate start is resolved against the business timezone;
	 * times that do not exist (spring-forward DST gap) are skipped, and the end is
	 * derived from the real start instant + duration so it survives DST shifts.
	 *
	 * @since 1.0.0
	 *
	 * @param DateTimeImmutable $date       The day.
	 * @param array             $timeRanges Working ranges of the day.
	 * @param DateTimeZone      $businessTz The business timezone.
	 * @return array
	 */
	private function generateDailySlots( DateTimeImmutable $date, array $timeRanges, DateTimeZone $businessTz ): array {
		$daySlots = [];
		$now      = new DateTimeImmutable( 'now', $businessTz );
		$earliest = $now->modify( "+{$this->minNotice} hour" );
		$dateStr  = $date->format( 'Y-m-d' );
		$step     = $this->duration + $this->buffer;

		foreach ( $timeRanges as $range ) {
			$rangeStart = self::toMinutes( $range['start'] );
			$rangeEnd   = self::toMinutes( $range['end'] );

			for ( $cursor = $rangeStart; $cursor + $this->duration <= $rangeEnd; $cursor += $step ) {
				$startWall = self::minutesToTime( $cursor );
				$startDt   = $this->tz->parseWallTime( $dateStr, $startWall );

				if ( $startDt === null ) {
					continue;
				}

				// Enforce minimum notice against the real instant — this also keeps
				// past days (and late-night bleed into tomorrow) out of the grid.
				if ( $startDt < $earliest ) {
					continue;
				}

				$endWall = $startDt->modify( "+{$this->duration} minute" )->format( 'H:i:s' );

				if ( ! $this->isBooked( $dateStr, $startWall, $endWall ) ) {
					$daySlots[] = $startWall . '-' . $endWall;
				}
			}
		}

		return $daySlots;
	}

	/**
	 * Check whether a time overlaps a booking.
	 *
	 * @since 1.0.0
	 *
	 * @param string $date      Business-local date, Y-m-d.
	 * @param string $startWall Local start, H:i:s.
	 * @param string $endWall   Local end, H:i:s.
	 * @return bool
	 */
	private function isBooked( string $date, string $startWall, string $endWall ): bool {
		// A slot ending exactly at midnight formats as 00:00:00; compare it as
		// end-of-day so the lexicographic overlap check stays correct (booked
		// ranges already use the 24:00:00 sentinel from splitToLocalDays).
		if ( '00:00:00' === $endWall ) {
			$endWall = '24:00:00';
		}

		foreach ( $this->bookedSlots[ $date ] ?? [] as [$start, $end] ) {
			if ( $startWall < $end && $endWall > $start ) {
				return true;
			}
		}

		return false;
	}

	/**
	 * Convert a time of day to minutes since midnight.
	 *
	 * @since 1.0.0
	 *
	 * @param string $time Time of day, H:i or H:i:s.
	 * @return int
	 */
	private static function toMinutes( string $time ): int {
		return WallClock::minutes( $time ) ?? 0;
	}

	/**
	 * Convert minutes since midnight to a time of day.
	 *
	 * @since 1.0.0
	 *
	 * @param int $minutes Minutes since midnight.
	 * @return string
	 */
	private static function minutesToTime( int $minutes ): string {
		return sprintf( '%02d:%02d:00', intdiv( $minutes, 60 ), $minutes % 60 );
	}
}
