<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\Enums\BookingStatus;

class Booking extends Model {

	protected static $table_name = 'sb_bookings';

	/**
	 * Fetch all approved/pending bookings for a calendar month in one query.
	 * Returns bookings grouped by date: ['Y-m-d' => [['H:i:s', 'H:i:s'], ...]]
	 */
	public static function getBookedSlotsForMonth( int $month, int $year ): array {
		global $wpdb;

		$table    = static::getTableName( static::$table_name );
		$firstDay = sprintf( '%04d-%02d-01 00:00:00', $year, $month );
		$lastDay  = sprintf( '%04d-%02d-%02d 23:59:59', $year, $month, (int) ( new \DateTimeImmutable( sprintf( '%04d-%02d-01', $year, $month ) ) )->format( 't' ) );

		$rows = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT DATE(start_local) AS date, TIME(start_local) AS start_time, TIME(end_local) AS end_time FROM %i WHERE status IN (%s, %s) AND start_local BETWEEN %s AND %s',
				$table,
				BookingStatus::APPROVED,
				BookingStatus::PENDING,
				$firstDay,
				$lastDay,
			),
			ARRAY_A,
		);

		$byDate = array();
		foreach ( $rows as $row ) {
			$byDate[ $row['date'] ][] = array( $row['start_time'], $row['end_time'] );
		}

		return $byDate;
	}

	/**
	 * Check whether a UTC time window overlaps any approved/pending booking.
	 * Uses the standard half-open interval overlap: start_utc < end AND end_utc > start.
	 *
	 * @param DateTimeImmutable $start    Start of the proposed slot (any timezone; converted to UTC internally).
	 * @param DateTimeImmutable $end      End of the proposed slot.
	 * @param int|null          $excludeId Booking ID to exclude (used when updating an existing booking).
	 */
	public static function isBooked( DateTimeImmutable $start, DateTimeImmutable $end, ?int $excludeId = null ): bool {
		global $wpdb;

		$utc  = new DateTimeZone( 'UTC' );
		$sUtc = $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
		$eUtc = $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' );

		$table = static::getTableName( static::$table_name );

		if ( $excludeId !== null ) {
			$sql = $wpdb->prepare(
				'SELECT COUNT(*) FROM %i WHERE status IN (%s, %s) AND start_utc < %s AND end_utc > %s AND id != %d',
				$table,
				BookingStatus::APPROVED,
				BookingStatus::PENDING,
				$eUtc,
				$sUtc,
				$excludeId
			);
		} else {
			$sql = $wpdb->prepare(
				'SELECT COUNT(*) FROM %i WHERE status IN (%s, %s) AND start_utc < %s AND end_utc > %s',
				$table,
				BookingStatus::APPROVED,
				BookingStatus::PENDING,
				$eUtc,
				$sUtc
			);
		}

		// phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared -- $sql is the result of $wpdb->prepare() above
		$count = $wpdb->get_var( $sql );

		return (int) $count > 0;
	}
}
