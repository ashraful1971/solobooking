<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Support;

defined( 'ABSPATH' ) || exit;

final class Series {

	/**
	 * Sum $value( $row ) (default 1) per business-local day of $timestamp( $row ) (UTC),
	 * for every day of $period, zero-filled. Rows outside the period are ignored.
	 *
	 * @return array<string,int> Local date => sum.
	 */
	public static function byDay(
		Period $period,
		iterable $rows,
		callable $timestamp,
		?callable $value = null
	): array {
		$series = array_fill_keys( $period->days(), 0 );

		foreach ( $rows as $row ) {
			$stamp = $timestamp( $row );
			$day   = is_string( $stamp ) ? $period->localDay( $stamp ) : null;

			if ( null !== $day ) {
				$series[ $day ] += null === $value ? 1 : (int) $value( $row );
			}
		}

		return $series;
	}
}
