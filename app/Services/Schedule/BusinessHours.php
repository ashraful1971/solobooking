<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Schedule;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\ExceptionType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Support\WallClock;

/**
 * The hours the owner works on each local day: weekly hours, replaced by custom ("open")
 * hours for a date, minus time off. Notice, advance limits and bookings are not applied.
 */
class BusinessHours {

	private const DAYS = array( 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday' );

	private TimezoneService $tz;

	public function __construct( TimezoneService $tz ) {
		$this->tz = $tz;
	}

	/** @return array<string, array<int, array{start: string, end: string}>> Local date => windows (`H:i`), empty when closed. */
	public function windowsFor( Period $range ): array {
		$sources = $this->sources( $range );
		$weekly  = array();

		foreach ( $sources['weekly'] as $day => $ranges ) {
			$weekly[ $day ] = array_map( static fn ( array $hours ) => array( self::minutes( $hours['start'] ), self::minutes( $hours['end'] ) ), $ranges );
		}

		return $this->project( $range, $weekly, $sources, array() );
	}

	/**
	 * The same projection for unsaved settings: draft weekly hours, staged date entries
	 * added and saved entries about to be removed skipped.
	 *
	 * @param array<string, array<int, array{0:int,1:int}>>                 $weekly Weekday => [start, end] minutes.
	 * @param array<int, array{type:string,date:string,start:int,end:int}> $staged Local date entries, minutes.
	 * @param int[]                                                         $skip   Saved exception ids.
	 * @return array<string, array<int, array{start: string, end: string}>>
	 */
	public function preview( Period $range, array $weekly, array $staged, array $skip ): array {
		return $this->project( $range, $weekly, $this->sources( $range, $skip ), $staged );
	}

	/**
	 * The stored inputs of effective hours, unmerged, as `H:i:s` strings: weekly hours per
	 * weekday (the default week when none are saved), and custom hours ("open") and time off
	 * ("blocked") per local date. The booking form's slots and the projections above both read it.
	 *
	 * @param int[] $skip Saved exception ids to leave out.
	 * @return array{weekly: array<string, array<int, array{start: string, end: string}>>, open: array<string, array<int, array{0: string, 1: string}>>, blocked: array<string, array<int, array{0: string, 1: string}>>}
	 */
	public function sources( Period $range, array $skip = array() ): array {
		$sources = array(
			'weekly'  => $this->weekly(),
			'open'    => array(),
			'blocked' => array(),
		);

		foreach ( ScheduleException::overlapping( ...$range->bounds() )->get() as $exception ) {
			if ( in_array( (int) $exception->id, $skip, true ) ) {
				continue;
			}

			$kind = ExceptionType::OPEN === $exception->type ? 'open' : 'blocked';

			foreach ( $this->tz->splitToLocalDays( $exception->start_utc, $exception->end_utc ) as $date => $spans ) {
				foreach ( $spans as $span ) {
					$sources[ $kind ][ $date ][] = $span;
				}
			}
		}

		return $sources;
	}

	private function project( Period $range, array $weekly, array $sources, array $staged ): array {
		$open    = self::toMinutes( $sources['open'] );
		$blocked = self::toMinutes( $sources['blocked'] );
		$result  = array();

		foreach ( $staged as $entry ) {
			if ( ExceptionType::OPEN === $entry['type'] ) {
				$open[ $entry['date'] ][] = array( $entry['start'], $entry['end'] );
			} else {
				$blocked[ $entry['date'] ][] = array( $entry['start'], $entry['end'] );
			}
		}

		foreach ( $range->days() as $date ) {
			$weekday = self::DAYS[ (int) gmdate( 'w', (int) strtotime( $date . ' UTC' ) ) ];
			$ranges  = isset( $open[ $date ] ) ? $open[ $date ] : ( $weekly[ $weekday ] ?? array() );
			$windows = $this->subtract( $this->merge( $ranges ), $blocked[ $date ] ?? array() );

			$result[ $date ] = array_map(
				static fn ( array $window ) => array(
					'start' => self::clock( $window[0] ),
					'end'   => self::clock( $window[1] ),
				),
				$windows
			);
		}

		return $result;
	}

	/** @return array<string, array<int, array{start: string, end: string}>> */
	private function weekly(): array {
		$stored = json_decode( (string) Option::get( 'availability' ), true );
		$hours  = array();

		foreach ( self::DAYS as $day ) {
			$ranges = is_array( $stored ) ? ( $stored[ $day ] ?? array() ) : array(
				array(
					'start' => '09:00:00',
					'end'   => '21:00:00',
				),
			);

			foreach ( (array) $ranges as $range ) {
				$hours[ $day ][] = array(
					'start' => (string) $range['start'],
					'end'   => (string) $range['end'],
				);
			}
		}

		return $hours;
	}

	/** Per-date `H:i:s` pairs as minute pairs. */
	private static function toMinutes( array $byDate ): array {
		foreach ( $byDate as $date => $spans ) {
			$byDate[ $date ] = array_map( static fn ( array $span ) => array( self::minutes( $span[0] ), self::minutes( $span[1] ) ), $spans );
		}

		return $byDate;
	}

	private function merge( array $ranges ): array {
		usort( $ranges, static fn ( array $a, array $b ) => $a[0] <=> $b[0] );
		$merged = array();

		foreach ( $ranges as $range ) {
			$last = count( $merged ) - 1;

			if ( $last >= 0 && $range[0] <= $merged[ $last ][1] ) {
				$merged[ $last ][1] = max( $merged[ $last ][1], $range[1] );
			} else {
				$merged[] = $range;
			}
		}

		return $merged;
	}

	private function subtract( array $windows, array $blocks ): array {
		foreach ( $blocks as $block ) {
			$next = array();

			foreach ( $windows as $window ) {
				if ( $block[0] > $window[0] ) {
					$next[] = array( $window[0], min( $window[1], $block[0] ) );
				}
				if ( $block[1] < $window[1] ) {
					$next[] = array( max( $window[0], $block[1] ), $window[1] );
				}
			}

			$windows = array_values( array_filter( $next, static fn ( array $window ) => $window[0] < $window[1] ) );
		}

		return $windows;
	}

	private static function minutes( string $time ): int {
		return WallClock::minutes( $time ) ?? 0;
	}

	private static function clock( int $minutes ): string {
		return sprintf( '%02d:%02d', intdiv( $minutes, 60 ), $minutes % 60 );
	}
}
