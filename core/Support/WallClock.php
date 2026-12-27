<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Support;

defined( 'ABSPATH' ) || exit;

/**
 * Business wall-clock times as minutes from local midnight. An end of midnight is stored as
 * `23:59:59` (or `24:00`) and reads as 1440, so the last hour of the day stays bookable.
 *
 * @since 1.0.0
 */
final class WallClock {

	/**
	 * Minutes in a day.
	 *
	 * @since 1.0.0
	 */
	public const MIDNIGHT = 1440;

	/**
	 * Convert a time of day to minutes, null when it is not valid.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $time `H:i` or `H:i:s`. Null when it is not a time of day.
	 * @return int|null
	 */
	public static function minutes( $time ): ?int {
		if ( ! is_string( $time ) || ! preg_match( '/^(\d{2}):(\d{2})(?::(\d{2}))?$/', $time, $parts ) ) {
			return null;
		}
		if ( $time === '23:59:59' || $time === '24:00' || $time === '24:00:00' ) {
			return self::MIDNIGHT;
		}

		$hours   = (int) $parts[1];
		$minutes = (int) $parts[2];
		$seconds = (int) ( $parts[3] ?? 0 );

		return $hours < 24 && $minutes < 60 && $seconds < 60 ? $hours * 60 + $minutes : null;
	}

	/**
	 * One day's `{start, end}` ranges as sorted minute pairs, or null when any range is
	 * malformed, empty or overlaps another.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $ranges List of ranges, each with `start` and `end` as H:i.
	 * @return array<int, array{0:int,1:int}>|null
	 */
	public static function ranges( $ranges ): ?array {
		if ( ! is_array( $ranges ) || array_values( $ranges ) !== $ranges ) {
			return null;
		}

		$pairs = [];
		foreach ( $ranges as $range ) {
			$start = is_array( $range ) ? self::minutes( $range['start'] ?? null ) : null;
			$end   = is_array( $range ) ? self::minutes( $range['end'] ?? null ) : null;

			if ( $start === null || $end === null || $end <= $start ) {
				return null;
			}
			$pairs[] = [ $start, $end ];
		}

		usort( $pairs, static fn ( array $a, array $b ) => $a[0] <=> $b[0] );
		for ( $i = 1, $count = count( $pairs ); $i < $count; $i++ ) {
			if ( $pairs[ $i ][0] < $pairs[ $i - 1 ][1] ) {
				return null;
			}
		}

		return $pairs;
	}
}
