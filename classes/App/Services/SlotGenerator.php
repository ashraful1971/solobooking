<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

use DateInterval;
use DatePeriod;
use DateTimeImmutable;

class SlotGenerator {

	private array $availability;
	private array $customAvailability;
	private int $duration;
	private int $buffer;
	private int $month;
	private int $year;
	private array $bookedSlots;

	public function __construct(
		array $availability,
		array $customAvailability,
		int $duration,
		int $buffer,
		int $month,
		int $year,
		array $bookedSlots = array()
	) {
		$this->availability       = $availability;
		$this->customAvailability = $customAvailability;
		$this->duration           = $duration;
		$this->buffer             = $buffer;
		$this->month              = $month;
		$this->year               = $year;
		$this->bookedSlots        = $bookedSlots;
	}

	public function generateMonthlySlots(): array {
		$tz        = wp_timezone();
		$lastDay   = cal_days_in_month( CAL_GREGORIAN, $this->month, $this->year );
		$startDate = new DateTimeImmutable( sprintf( '%04d-%02d-01', $this->year, $this->month ), $tz );
		$endDate   = new DateTimeImmutable( sprintf( '%04d-%02d-%02d', $this->year, $this->month, $lastDay ), $tz );

		$period = new DatePeriod( $startDate, new DateInterval( 'P1D' ), $endDate->modify( '+1 day' ) );
		$dates  = array();

		foreach ( $period as $date ) {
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
					$dates[ $key ] = $this->generateDailySlots( $date, $override['slots'] );
				}
			} elseif ( ! empty( $availability ) ) {
				$dates[ $key ] = $this->generateDailySlots( $date, $availability );
			}
		}

		return $dates;
	}

	private function generateDailySlots( DateTimeImmutable $date, array $timeRanges ): array {
		$daySlots      = array();
		$now           = new DateTimeImmutable( 'now', wp_timezone() );
		$isToday       = $date->format( 'Y-m-d' ) === $now->format( 'Y-m-d' );
		$totalInterval = $this->duration + $this->buffer;
		$dateStr       = $date->format( 'Y-m-d' );

		foreach ( $timeRanges as $timeRange ) {
			$rangeStart = DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', "$dateStr {$timeRange['start']}" );
			$rangeEnd   = DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', "$dateStr {$timeRange['end']}" );

			// For today: earliest bookable slot is the next full hour (1h lead time)
			if ( $isToday ) {
				$nextHour   = (int) $now->format( 'H' ) + 1;
				$todayStart = $now->setTime( $nextHour, 0, 0 );
				$current    = $todayStart > $rangeStart ? $todayStart : $rangeStart;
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
