<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Constants\ExceptionType;
use Techimium\SoloBooking\Core\Database\Model;
use Techimium\SoloBooking\Core\Database\QueryBuilder;

class ScheduleException extends Model {

	protected static $table_name = 'sb_schedule_exceptions';

	protected static $fillable = array( 'type', 'start_utc', 'end_utc', 'source', 'external_id', 'title' );

	protected static $casts = array( 'id' => 'int' );

	public static function notFoundMessage(): string {
		return __( 'Schedule exception not found.', 'solo-booking' );
	}

	/** Exceptions overlapping a UTC window. */
	public static function overlapping( string $startUtc, string $endUtc ): QueryBuilder {
		return static::query()->where( 'start_utc', '<', $endUtc )->where( 'end_utc', '>', $startUtc );
	}

	/**
	 * Whether any block exception overlaps the given window (authoritative check
	 * used when creating a booking). Input may be in any timezone; compared in UTC.
	 */
	public static function overlapsBlock( DateTimeImmutable $start, DateTimeImmutable $end ): bool {
		$utc = new DateTimeZone( 'UTC' );

		return static::overlapping( $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' ), $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' ) )
			->where( 'type', ExceptionType::BLOCK )
			->exists();
	}
}
