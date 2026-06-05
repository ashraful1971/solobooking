<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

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

			$key          = $date->format( 'Y-m-d' );
			$dayName      = strtolower( $date->format( 'l' ) );
			$availability = $this->availability[ $dayName ] ?? array();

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
			} elseif ( ! empty( $availability ) ) {
				$dates[ $key ] = $this->generateDailySlots( $date, $availability, $businessTz );
			}
		}

		return $dates;
	}

	private function generateDailySlots( DateTimeImmutable $date, array $timeRanges, DateTimeZone $businessTz ): array {
		$daySlots      = array();
		$now           = new DateTimeImmutable( 'now', $businessTz );
		$isToday       = $date->format( 'Y-m-d' ) === $now->format( 'Y-m-d' );
		$totalInterval = $this->duration + $this->buffer;
		$dateStr       = $date->format( 'Y-m-d' );

		foreach ( $timeRanges as $timeRange ) {
			$rangeStart = DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', "$dateStr {$timeRange['start']}", $businessTz );
			$rangeEnd   = DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', "$dateStr {$timeRange['end']}", $businessTz );

			if ( $isToday ) {
				$earliest = $now->modify( "+{$this->minNotice} hour" );
				$current  = $earliest > $rangeStart ? $earliest : $rangeStart;
			} else {
				$current = $rangeStart;
			}

			while ( $current->modify( "+{$this->duration} minute" ) <= $rangeEnd ) {
				if ( ! $this->isBooked( $current ) ) {
					$daySlots[] = $current->format( 'H:i:s' ) . '-' . $current->modify( "+{$this->duration} minute" )->format( 'H:i:s' );
				}
				$current = $current->modify( "+{$totalInterval} minute" );
			}
		}

		return $daySlots;
	}

	private function isBooked( DateTimeImmutable $slot ): bool {
		$date      = $slot->format( 'Y-m-d' );
		$slotStart = $slot->format( 'H:i:s' );
		$slotEnd   = $slot->modify( "+{$this->duration} minute" )->format( 'H:i:s' );

		foreach ( $this->bookedSlots[ $date ] ?? array() as [$start, $end] ) {
			if ( $slotStart < $end && $slotEnd > $start ) {
				return true;
			}
		}

		return false;
	}
}
