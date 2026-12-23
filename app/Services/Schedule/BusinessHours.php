<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Schedule;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\ExceptionType;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\DTOs\HoursPreviewData;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Support\WallClock;

/**
 * The hours the owner works on each local day: weekly hours, replaced by custom ("open")
 * hours for a date, minus time off. Notice, advance limits and bookings are not applied.
 *
 * @since 1.0.0
 */
class BusinessHours {

	/**
	 * Weekday names, Sunday first.
	 *
	 * @since 1.0.0
	 */
	private const DAYS = [ 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday' ];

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
	 * @param TimezoneService $tz Knows the business timezone.
	 */
	public function __construct( TimezoneService $tz ) {
		$this->tz = $tz;
	}

	/**
	 * Get the working hours of each day.
	 *
	 * @since 1.0.0
	 *
	 * @param Period $range Days to cover.
	 * @return array<string, array<int, array{start: string, end: string}>> Local date => windows (`H:i`), empty when closed.
	 */
	public function windowsFor( Period $range ): array {
		$sources = $this->sources( $range );
		$weekly  = [];

		foreach ( $sources['weekly'] as $day => $ranges ) {
			$weekly[ $day ] = array_map( static fn ( array $hours ) => [ self::minutes( $hours['start'] ), self::minutes( $hours['end'] ) ], $ranges );
		}

		return $this->project( $range, $weekly, $sources, [] );
	}

	/**
	 * The same projection for unsaved settings: draft weekly hours, staged date entries
	 * added and saved entries about to be removed skipped.
	 *
	 * @since 1.0.0
	 *
	 * @param Period                                                       $range  Days to cover.
	 * @param array<string, array<int, array{0:int,1:int}>>                $weekly Weekday => [start, end] minutes.
	 * @param array<int, array{type:string,date:string,start:int,end:int}> $staged Local date entries, minutes.
	 * @param int[]                                                        $skip   Saved exception ids.
	 * @return array<string, array<int, array{start: string, end: string}>>
	 */
	public function preview( Period $range, array $weekly, array $staged, array $skip ): array {
		return $this->project( $range, $weekly, $this->sources( $range, $skip ), $staged );
	}

	/**
	 * Get the previewed hours of the requested days only.
	 *
	 * @since 1.0.0
	 *
	 * @param HoursPreviewData $data Unsaved hours and the days to show.
	 * @return array<string,array<int,array{start: string, end: string}>>
	 */
	public function previewDates( HoursPreviewData $data ): array {
		$range = Period::between( $data->dates[0], $data->dates[ count( $data->dates ) - 1 ], $this->tz );

		return array_intersect_key( $this->preview( $range, $data->weekly, $data->staged, $data->skip ), array_flip( $data->dates ) );
	}

	/**
	 * The stored inputs of effective hours, unmerged, as `H:i:s` strings: weekly hours per
	 * weekday (the default week when none are saved), and custom hours ("open") and time off
	 * ("blocked") per local date. The booking form's slots and the projections above both read it.
	 *
	 * @since 1.0.0
	 *
	 * @param Period $range Days to cover.
	 * @param int[]  $skip  Saved exception ids to leave out.
	 * @return array{weekly: array<string, array<int, array{start: string, end: string}>>, open: array<string, array<int, array{0: string, 1: string}>>, blocked: array<string, array<int, array{0: string, 1: string}>>}
	 */
	public function sources( Period $range, array $skip = [] ): array {
		$sources = [
			'weekly'  => $this->weekly(),
			'open'    => [],
			'blocked' => [],
		];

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

	/**
	 * Work out the hours of each day from the weekly hours and exceptions.
	 *
	 * @since 1.0.0
	 *
	 * @param Period $range   Days to cover.
	 * @param array  $weekly  Weekday => ranges of [start, end] in minutes.
	 * @param array  $sources Bookings and exceptions that change the hours.
	 * @param array  $staged  Exceptions that are not saved yet.
	 * @return array
	 */
	private function project( Period $range, array $weekly, array $sources, array $staged ): array {
		$open    = self::toMinutes( $sources['open'] );
		$blocked = self::toMinutes( $sources['blocked'] );
		$result  = [];

		foreach ( $staged as $entry ) {
			if ( ExceptionType::OPEN === $entry['type'] ) {
				$open[ $entry['date'] ][] = [ $entry['start'], $entry['end'] ];
			} else {
				$blocked[ $entry['date'] ][] = [ $entry['start'], $entry['end'] ];
			}
		}

		foreach ( $range->days() as $date ) {
			$weekday = self::DAYS[ (int) gmdate( 'w', (int) strtotime( $date . ' UTC' ) ) ];
			$ranges  = isset( $open[ $date ] ) ? $open[ $date ] : ( $weekly[ $weekday ] ?? [] );
			$windows = $this->subtract( $this->merge( $ranges ), $blocked[ $date ] ?? [] );

			$result[ $date ] = array_map(
				static fn ( array $window ) => [
					'start' => self::clock( $window[0] ),
					'end'   => self::clock( $window[1] ),
				],
				$windows
			);
		}

		return $result;
	}

	/**
	 * Get the saved weekly hours.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string, array<int, array{start: string, end: string}>>
	 */
	private function weekly(): array {
		$stored = json_decode( (string) Option::get( OptionName::AVAILABILITY ), true );
		$hours  = [];

		foreach ( self::DAYS as $day ) {
			$ranges = is_array( $stored ) ? ( $stored[ $day ] ?? [] ) : [
				[
					'start' => '09:00:00',
					'end'   => '21:00:00',
				],
			];

			foreach ( (array) $ranges as $range ) {
				$hours[ $day ][] = [
					'start' => (string) $range['start'],
					'end'   => (string) $range['end'],
				];
			}
		}

		return $hours;
	}

	/**
	 * Per-date `H:i:s` pairs as minute pairs.
	 *
	 * @since 1.0.0
	 *
	 * @param array $byDate Date => list of ranges.
	 * @return array
	 */
	private static function toMinutes( array $byDate ): array {
		foreach ( $byDate as $date => $spans ) {
			$byDate[ $date ] = array_map( static fn ( array $span ) => [ self::minutes( $span[0] ), self::minutes( $span[1] ) ], $spans );
		}

		return $byDate;
	}

	/**
	 * Join ranges that touch or overlap.
	 *
	 * @since 1.0.0
	 *
	 * @param array $ranges Ranges of [start, end] in minutes.
	 * @return array
	 */
	private function merge( array $ranges ): array {
		usort( $ranges, static fn ( array $a, array $b ) => $a[0] <=> $b[0] );
		$merged = [];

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

	/**
	 * Take blocked ranges out of open ones.
	 *
	 * @since 1.0.0
	 *
	 * @param array $windows Open ranges of [start, end] in minutes.
	 * @param array $blocks  Ranges to take away, [start, end] in minutes.
	 * @return array
	 */
	private function subtract( array $windows, array $blocks ): array {
		foreach ( $blocks as $block ) {
			$next = [];

			foreach ( $windows as $window ) {
				if ( $block[0] > $window[0] ) {
					$next[] = [ $window[0], min( $window[1], $block[0] ) ];
				}
				if ( $block[1] < $window[1] ) {
					$next[] = [ max( $window[0], $block[1] ), $window[1] ];
				}
			}

			$windows = array_values( array_filter( $next, static fn ( array $window ) => $window[0] < $window[1] ) );
		}

		return $windows;
	}

	/**
	 * Convert a time of day to minutes since midnight.
	 *
	 * @since 1.0.0
	 *
	 * @param string $time Time of day, H:i or H:i:s.
	 * @return int
	 */
	private static function minutes( string $time ): int {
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
	private static function clock( int $minutes ): string {
		return sprintf( '%02d:%02d', intdiv( $minutes, 60 ), $minutes % 60 );
	}
}
