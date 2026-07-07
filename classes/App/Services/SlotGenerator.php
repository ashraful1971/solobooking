<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use DateInterval;
use DatePeriod;
use DateTimeImmutable;
use DateTimeZone;

class SlotGenerator {

	private array $availability;
	private array $customAvailability;
	private int $duration;
	private int $buffer;
	private int $month;
	private int $year;
	private array $bookedSlots;
	private TimezoneService $tz;
	private int $minNotice;
	private int $maxAdvance;

	public function __construct(
		array $availability,
		array $customAvailability,
		int $duration,
		int $buffer,
		int $month,
		int $year,
		array $bookedSlots = array(),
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

	public function generateMonthlySlots(): array {
		$businessTz = $this->tz->getBusinessTimezone();
		$lastDay    = cal_days_in_month( CAL_GREGORIAN, $this->month, $this->year );
		$startDate  = new DateTimeImmutable( sprintf( '%04d-%02d-01', $this->year, $this->month ), $businessTz );
		$endDate    = new DateTimeImmutable( sprintf( '%04d-%02d-%02d', $this->year, $this->month, $lastDay ), $businessTz );
		$now        = new DateTimeImmutable( 'now', $businessTz );
		$cutoff     = $now->modify( "+{$this->maxAdvance} days" );

		$period = new DatePeriod( $startDate, new DateInterval( 'P1D' ), $endDate->modify( '+1 day' ) );
		$dates  = array();

		foreach ( $period as $date ) {
			if ( $date > $cutoff ) {
				break;
			}

			$key     = $date->format( 'Y-m-d' );
			$dayName = strtolower( $date->format( 'l' ) );
			$ranges  = $this->availability[ $dayName ] ?? array();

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
	 */
	private function generateDailySlots( DateTimeImmutable $date, array $timeRanges, DateTimeZone $businessTz ): array {
		$daySlots = array();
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

	private function isBooked( string $date, string $startWall, string $endWall ): bool {
		// A slot ending exactly at midnight formats as 00:00:00; compare it as
		// end-of-day so the lexicographic overlap check stays correct (booked
		// ranges already use the 24:00:00 sentinel from splitToLocalDays).
		if ( '00:00:00' === $endWall ) {
			$endWall = '24:00:00';
		}

		foreach ( $this->bookedSlots[ $date ] ?? array() as [$start, $end] ) {
			if ( $startWall < $end && $endWall > $start ) {
				return true;
			}
		}

		return false;
	}

	private static function toMinutes( string $time ): int {
		$parts = explode( ':', $time );

		return (int) $parts[0] * 60 + (int) ( $parts[1] ?? 0 );
	}

	private static function minutesToTime( int $minutes ): string {
		return sprintf( '%02d:%02d:00', intdiv( $minutes, 60 ), $minutes % 60 );
	}
}
