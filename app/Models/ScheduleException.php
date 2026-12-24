<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Constants\ExceptionType;
use Techimium\SoloBooking\Core\Database\Model;
use Techimium\SoloBooking\Core\Database\QueryBuilder;

/**
 * Time off or extra hours on a date.
 *
 * @since 1.0.0
 */
class ScheduleException extends Model {

	/**
	 * Table without the WordPress prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected static string $tableName = 'sb_schedule_exceptions';

	/**
	 * Columns that may be written; others are ignored.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	protected static array $fillable = [ 'type', 'start_utc', 'end_utc', 'source', 'external_id', 'title' ];

	/**
	 * Types columns are converted to when read.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected static array $casts = [ 'id' => 'int' ];

	/**
	 * Get the translated message shown when a record does not exist.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public static function notFoundMessage(): string {
		return __( 'Schedule exception not found.', 'solo-booking' );
	}

	/**
	 * Exceptions overlapping a UTC window.
	 *
	 * @since 1.0.0
	 *
	 * @param string $startUtc Start in UTC, Y-m-d H:i:s.
	 * @param string $endUtc   End in UTC, Y-m-d H:i:s.
	 * @return QueryBuilder
	 */
	public static function overlapping( string $startUtc, string $endUtc ): QueryBuilder {
		return static::query()->where( 'start_utc', '<', $endUtc )->where( 'end_utc', '>', $startUtc );
	}

	/**
	 * Whether any block exception overlaps the given window (authoritative check
	 * used when creating a booking). Input may be in any timezone; compared in UTC.
	 *
	 * @since 1.0.0
	 *
	 * @param DateTimeImmutable $start Start of the time to check.
	 * @param DateTimeImmutable $end   End of the time to check.
	 * @return bool
	 */
	public static function overlapsBlock( DateTimeImmutable $start, DateTimeImmutable $end ): bool {
		$utc = new DateTimeZone( 'UTC' );

		return static::overlapping( $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' ), $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' ) )
			->where( 'type', ExceptionType::BLOCK )
			->exists();
	}
}
