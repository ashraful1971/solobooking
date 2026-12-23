<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use InvalidArgumentException;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;

/**
 * An inclusive range of business-local days, expressed as UTC bounds for queries
 * (`start <= ts < end`) and as a list of local dates for charts.
 */
final class Period {

	public const ENDS_BEFORE_START = 'The period ends before it starts.';
	public const TOO_LONG          = 'The period is too long.';
	public const UNKNOWN_PRESET    = 'Unknown period preset.';
	public const INVALID_DATE      = 'Invalid date.';


	public const MAX_DAYS = 366;

	private const PRESETS = array( 'today', 'last_7_days', 'last_30_days', 'this_month', 'last_month' );

	private string $startDate;

	private string $endDate;

	private TimezoneService $tz;

	private function __construct( string $startDate, string $endDate, TimezoneService $tz ) {
		$this->startDate = $startDate;
		$this->endDate   = $endDate;
		$this->tz        = $tz;
	}

	/** Inclusive local dates, `Y-m-d`, at most $maxDays long (default MAX_DAYS). */
	public static function between( string $startDate, string $endDate, TimezoneService $tz, ?int $maxDays = null ): self {
		$start = self::parseDate( $startDate );
		$end   = self::parseDate( $endDate );

		if ( $end < $start ) {
			throw new InvalidArgumentException( self::ENDS_BEFORE_START ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal constant, translated by DashboardService.
		}

		if ( (int) $start->diff( $end )->days + 1 > ( $maxDays ?? self::MAX_DAYS ) ) {
			throw new InvalidArgumentException( self::TOO_LONG ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal constant, translated by DashboardService.
		}

		return new self( $startDate, $endDate, $tz );
	}

	/** today | last_7_days | last_30_days (all end today) | this_month (first of the month through today) | last_month (the previous calendar month). */
	public static function preset( string $name, TimezoneService $tz, ?DateTimeImmutable $now = null ): self {
		if ( ! in_array( $name, self::PRESETS, true ) ) {
			throw new InvalidArgumentException( self::UNKNOWN_PRESET ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal constant, translated by DashboardService.
		}

		$now   = $now ?? new DateTimeImmutable( 'now', new DateTimeZone( 'UTC' ) );
		$today = $now->setTimezone( $tz->getBusinessTimezone() );
		$end   = $today->format( 'Y-m-d' );

		switch ( $name ) {
			case 'last_7_days':
				$start = $today->modify( '-6 days' )->format( 'Y-m-d' );
				break;
			case 'last_30_days':
				$start = $today->modify( '-29 days' )->format( 'Y-m-d' );
				break;
			case 'this_month':
				$start = $today->format( 'Y-m-01' );
				break;
			case 'last_month':
				$start = $today->modify( 'first day of last month' )->format( 'Y-m-d' );
				$end   = $today->modify( 'last day of last month' )->format( 'Y-m-d' );
				break;
			default:
				$start = $end;
		}

		return new self( $start, $end, $tz );
	}

	/** A preset when given, else from/to, else the default preset. */
	public static function fromInput(
		?string $preset,
		?string $from,
		?string $to,
		TimezoneService $tz,
		string $fallback = 'last_30_days'
	): self {
		if ( null !== $preset && '' !== $preset ) {
			return self::preset( $preset, $tz );
		}

		if ( null !== $from && '' !== $from && null !== $to && '' !== $to ) {
			return self::between( $from, $to, $tz );
		}

		return self::preset( $fallback, $tz );
	}

	public function startDate(): string {
		return $this->startDate;
	}

	public function endDate(): string {
		return $this->endDate;
	}

	/** @return string[] Local dates, oldest first. */
	public function days(): array {
		$days   = array();
		$cursor = self::parseDate( $this->startDate );

		while ( $cursor->format( 'Y-m-d' ) <= $this->endDate ) {
			$days[] = $cursor->format( 'Y-m-d' );
			$cursor = $cursor->modify( '+1 day' );
		}

		return $days;
	}

	public function dayCount(): int {
		return count( $this->days() );
	}

	/** Start of the first local day, UTC, inclusive. */
	public function startUtc(): string {
		return $this->dayStartUtc( $this->startDate );
	}

	/** Start of the day after the last local day, UTC, exclusive. */
	public function endUtc(): string {
		return $this->dayStartUtc( self::parseDate( $this->endDate )->modify( '+1 day' )->format( 'Y-m-d' ) );
	}

	/** @return string[] [startUtc, endUtc) for `where_range( $column, ...$period->bounds() )`. */
	public function bounds(): array {
		return array( $this->startUtc(), $this->endUtc() );
	}

	/** Local date of a UTC timestamp, or null when it falls outside the period or is unparseable. */
	public function localDay( string $utcTimestamp ): ?string {
		try {
			$instant = new DateTimeImmutable( $utcTimestamp, new DateTimeZone( 'UTC' ) );
			$day     = $instant->setTimezone( $this->tz->getBusinessTimezone() )->format( 'Y-m-d' );
		} catch ( \Exception $e ) {
			return null;
		}

		return $day >= $this->startDate && $day <= $this->endDate ? $day : null;
	}

	/** A day whose midnight is in a DST gap starts at the first valid instant (PHP rolls the wall time forward). */
	private function dayStartUtc( string $date ): string {
		$start = $this->tz->parseWallTime( $date, '00:00:00' )
			?? new DateTimeImmutable( $date . ' 00:00:00', $this->tz->getBusinessTimezone() );

		return $start->setTimezone( new DateTimeZone( 'UTC' ) )->format( 'Y-m-d H:i:s' );
	}

	private static function parseDate( string $date ): DateTimeImmutable {
		$parsed = DateTimeImmutable::createFromFormat( '!Y-m-d', $date, new DateTimeZone( 'UTC' ) );

		if ( false === $parsed || $parsed->format( 'Y-m-d' ) !== $date ) {
			throw new InvalidArgumentException( self::INVALID_DATE ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal constant, translated by DashboardService.
		}

		return $parsed;
	}
}
