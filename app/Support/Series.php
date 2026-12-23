<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

/**
 * Turns rows into daily figures for charts.
 *
 * @since 1.0.0
 */
final class Series {

	/**
	 * Sum $value( $row ) (default 1) per business-local day of $timestamp( $row ) (UTC),
	 * for every day of $period, zero-filled. Rows outside the period are ignored.
	 *
	 * @since 1.0.0
	 *
	 * @param Period        $period    Business-local days to cover.
	 * @param iterable      $rows      Rows to count or add up.
	 * @param callable      $timestamp Returns a row's UTC time.
	 * @param callable|null $value     Returns what a row adds, null to count rows.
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

	/**
	 * Fold a zero-filled day map into consecutive buckets of ceil( days / $maxBuckets ) days; the
	 * last bucket may be shorter. Every day lands in exactly one bucket.
	 *
	 * @since 1.0.0
	 *
	 * @param array<string,int> $byDay      Local date => amount, oldest first.
	 * @param int               $maxBuckets Most bars in the chart.
	 * @return array{step:int, buckets:array<int,array{start:string,end:string,amount:int}>}
	 */
	public static function buckets( array $byDay, int $maxBuckets = 16 ): array {
		$days    = array_keys( $byDay );
		$step    = max( 1, (int) ceil( count( $days ) / max( 1, $maxBuckets ) ) );
		$buckets = [];

		foreach ( array_chunk( $days, $step ) as $chunk ) {
			$buckets[] = [
				'start'  => (string) $chunk[0],
				'end'    => (string) end( $chunk ),
				'amount' => array_sum( array_map( static fn ( $day ) => (int) $byDay[ $day ], $chunk ) ),
			];
		}

		return [
			'step'    => $step,
			'buckets' => $buckets,
		];
	}
}
