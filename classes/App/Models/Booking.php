<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

use DateTimeImmutable;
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
		$firstDay = sprintf( '%04d-%02d-01', $year, $month );
		$lastDay  = sprintf( '%04d-%02d-%02d', $year, $month, cal_days_in_month( CAL_GREGORIAN, $month, $year ) );

		$rows = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT date, start_time, end_time FROM %i WHERE status IN (%s, %s) AND date BETWEEN %s AND %s',
				$table,
				BookingStatus::APPROVED->value,
				BookingStatus::PENDING->value,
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

	public static function isBooked( DateTimeImmutable $start, DateTimeImmutable $end ) {
		global $wpdb;

		$st = $wpdb->prepare(
			'SELECT COUNT(*) AS booked_count FROM %i
            WHERE (status = %s OR status = %s) AND date = %s
              AND (
                    (%s BETWEEN start_time AND end_time AND %s != end_time) 
                        OR 
                   ( %s BETWEEN start_time AND end_time AND %s != start_time )
                        OR 
                    start_time <= %s AND end_time >= %s
                )',
			array(
				static::getTableName( static::$table_name ),
				BookingStatus::APPROVED->value,
				BookingStatus::PENDING->value,
				$start->format( 'Y-m-d' ),
				$start->format( 'H:i:s' ),
				$start->format( 'H:i:s' ),
				$end->format( 'H:i:s' ),
				$end->format( 'H:i:s' ),
				$start->format( 'H:i:s' ),
				$end->format( 'H:i:s' ),
			)
		);

		// phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared -- $st is the result of $wpdb->prepare() above
		$result = $wpdb->get_row( $st );

		return $result->booked_count > 0;
	}
}
