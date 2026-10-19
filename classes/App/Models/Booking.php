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
	 * Find booking IDs whose own name or joined booking type's name matches $term.
	 * Bypasses QueryBuilder's `where(..., 'LIKE', ...)` (which double-escapes `%`
	 * and never wraps the term in wildcards) by building the LIKE pattern directly
	 * with `$wpdb->esc_like()`, the same way the rest of this model hand-writes SQL.
	 *
	 * @return int[]
	 */
	public static function search( string $term ): array {
		global $wpdb;

		$bookingsTable = static::tableName();
		$typesTable    = BookingType::tableName();
		$like          = '%' . $wpdb->esc_like( $term ) . '%';

		$ids = $wpdb->get_col(
			$wpdb->prepare(
				'SELECT b.id FROM %i b LEFT JOIN %i t ON b.booking_type_id = t.id WHERE b.name LIKE %s OR t.name LIKE %s',
				$bookingsTable,
				$typesTable,
				$like,
				$like
			)
		);

		return array_map( 'intval', $ids );
	}

	/**
	 * Count bookings grouped by status, across the full dataset (not a single page).
	 *
	 * @return array<string,int>
	 */
	public static function countsByStatus(): array {
		global $wpdb;

		$rows = $wpdb->get_results(
			$wpdb->prepare( 'SELECT status, COUNT(*) AS count FROM %i GROUP BY status', static::tableName() ),
			ARRAY_A
		);

		$counts = array();
		foreach ( $rows as $row ) {
			$counts[ $row['status'] ] = (int) $row['count'];
		}

		return $counts;
	}

	/**
	 * Find bookings by exact customer email, one page at a time, joined with the
	 * booking type's name. Used by the privacy exporter/eraser (see
	 * Hooks\Actions\RegisterPrivacyHooks) — the exporter uses $page for genuine
	 * OFFSET-based paging since export doesn't mutate data between calls; the
	 * eraser always requests page 1, since each erased row stops matching $email
	 * and the "next page" is therefore always at offset 0.
	 *
	 * @return object[]
	 */
	public static function findByEmail( string $email, int $page, int $perPage = 20 ): array {
		global $wpdb;

		$offset = ( max( 1, $page ) - 1 ) * $perPage;

		return $wpdb->get_results(
			$wpdb->prepare(
				'SELECT b.*, t.name AS booking_type_name FROM %i b LEFT JOIN %i t ON b.booking_type_id = t.id
				 WHERE b.email = %s ORDER BY b.id ASC LIMIT %d OFFSET %d',
				static::tableName(),
				BookingType::tableName(),
				$email,
				$perPage,
				$offset
			)
		);
	}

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
