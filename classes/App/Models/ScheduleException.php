<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\Enums\ExceptionType;

class ScheduleException extends Model {

	protected static $table_name = 'sb_schedule_exceptions';

	/**
	 * All exceptions overlapping a UTC window, as ['type','start_utc','end_utc'] rows.
	 */
	public static function overlappingUtc( string $startUtc, string $endUtc ): array {
		global $wpdb;

		$table = static::getTableName( static::$table_name );

		$rows = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT type, start_utc, end_utc FROM %i WHERE start_utc < %s AND end_utc > %s',
				$table,
				$endUtc,
				$startUtc
			),
			ARRAY_A
		);

		return $rows ?: array();
	}

	/**
	 * Whether any block exception overlaps the given window (authoritative check
	 * used when creating a booking). Input may be in any timezone; compared in UTC.
	 */
	public static function overlapsBlock( DateTimeImmutable $start, DateTimeImmutable $end ): bool {
		global $wpdb;

		$utc   = new DateTimeZone( 'UTC' );
		$sUtc  = $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
		$eUtc  = $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
		$table = static::getTableName( static::$table_name );

		$count = $wpdb->get_var(
			$wpdb->prepare(
				'SELECT COUNT(*) FROM %i WHERE type = %s AND start_utc < %s AND end_utc > %s',
				$table,
				ExceptionType::BLOCK,
				$eUtc,
				$sUtc
			)
		);

		return (int) $count > 0;
	}
}
