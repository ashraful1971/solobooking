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
 *
 * @since 1.0.0
 */
final class Period {

	/**
	 * Reason: the dates are the wrong way round.
	 *
	 * @since 1.0.0
	 */
	public const ENDS_BEFORE_START = 'The period ends before it starts.';

	/**
	 * Reason: more days than allowed.
	 *
	 * @since 1.0.0
	 */
	public const TOO_LONG = 'The period is too long.';

	/**
	 * Reason: no such preset.
	 *
	 * @since 1.0.0
	 */
	public const UNKNOWN_PRESET = 'Unknown period preset.';

	/**
	 * Reason: not a date.
	 *
	 * @since 1.0.0
	 */
	public const INVALID_DATE = 'Invalid date.';


	/**
	 * Longest period allowed by default.
	 *
	 * @since 1.0.0
	 */
	public const MAX_DAYS = 366;

	/**
	 * Names of the presets.
	 *
	 * @since 1.0.0
	 */
	private const PRESETS = [ 'today', 'last_7_days', 'last_30_days', 'this_month', 'last_month' ];

	/**
	 * First business-local date, Y-m-d.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private string $startDate;

	/**
	 * Last business-local date, Y-m-d.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private string $endDate;

	/**
	 * Knows the business timezone.
	 *
	 * @since 1.0.0
	 * @var TimezoneService
	 */
	private TimezoneService $tz;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param string          $startDate First business-local date, Y-m-d.
	 * @param string          $endDate   Last business-local date, Y-m-d.
	 * @param TimezoneService $tz        Knows the business timezone.
	 */
	private function __construct( string $startDate, string $endDate, TimezoneService $tz ) {
		$this->startDate = $startDate;
		$this->endDate   = $endDate;
		$this->tz        = $tz;
	}

	/**
	 * Inclusive local dates, `Y-m-d`, at most $maxDays long (default MAX_DAYS).
	 *
	 * @since 1.0.0
	 *
	 * @param string          $startDate First business-local date, Y-m-d.
	 * @param string          $endDate   Last business-local date, Y-m-d.
	 * @param TimezoneService $tz        Knows the business timezone.
	 * @param int|null        $maxDays   Longest period allowed, null for MAX_DAYS.
	 * @return self
	 */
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

	/**
	 * today | last_7_days | last_30_days (all end today) | this_month (first of the month through today) | last_month (the previous calendar month).
	 *
	 * @since 1.0.0
	 *
	 * @param string                 $name One of PRESETS.
	 * @param TimezoneService        $tz   Knows the business timezone.
	 * @param DateTimeImmutable|null $now  Moment to count as now, null for the current time.
	 * @return self
	 */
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

	/**
	 * A preset when given, else from/to, else the default preset.
	 *
	 * @since 1.0.0
	 *
	 * @param string|null     $preset   One of the presets, null or '' when dates are given.
	 * @param string|null     $from     First business-local date, Y-m-d.
	 * @param string|null     $to       Last business-local date, Y-m-d.
	 * @param TimezoneService $tz       Knows the business timezone.
	 * @param string          $fallback Preset used when nothing is given.
	 * @return self
	 */
	public static function fromInput(
		?string $preset,
		?string $from,
		?string $to,
		TimezoneService $tz,
		string $fallback = 'last_30_days'
	): self {
		if ( $preset !== null && $preset !== '' ) {
			return self::preset( $preset, $tz );
		}

		if ( $from !== null && $from !== '' && $to !== null && $to !== '' ) {
			return self::between( $from, $to, $tz );
		}

		return self::preset( $fallback, $tz );
	}

	/**
	 * Get the first date.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function startDate(): string {
		return $this->startDate;
	}

	/**
	 * Get the last date.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function endDate(): string {
		return $this->endDate;
	}

	/**
	 * List every date.
	 *
	 * @since 1.0.0
	 *
	 * @return string[] Local dates, oldest first.
	 */
	public function days(): array {
		$days   = [];
		$cursor = self::parseDate( $this->startDate );

		while ( $cursor->format( 'Y-m-d' ) <= $this->endDate ) {
			$days[] = $cursor->format( 'Y-m-d' );
			$cursor = $cursor->modify( '+1 day' );
		}

		return $days;
	}

	/**
	 * Count the days.
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	public function dayCount(): int {
		return count( $this->days() );
	}

	/**
	 * Start of the first local day, UTC, inclusive.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function startUtc(): string {
		return $this->dayStartUtc( $this->startDate );
	}

	/**
	 * Start of the day after the last local day, UTC, exclusive.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function endUtc(): string {
		return $this->dayStartUtc( self::parseDate( $this->endDate )->modify( '+1 day' )->format( 'Y-m-d' ) );
	}

	/**
	 * Get the UTC start and the UTC end, which is not part of the period.
	 *
	 * @since 1.0.0
	 *
	 * @return string[] [startUtc, endUtc) for `whereRange( $column, ...$period->bounds() )`.
	 */
	public function bounds(): array {
		return [ $this->startUtc(), $this->endUtc() ];
	}

	/**
	 * Local date of a UTC timestamp, or null when it falls outside the period or is unparseable.
	 *
	 * @since 1.0.0
	 *
	 * @param string $utcTimestamp UTC time, Y-m-d H:i:s.
	 * @return string|null
	 */
	public function localDay( string $utcTimestamp ): ?string {
		try {
			$instant = new DateTimeImmutable( $utcTimestamp, new DateTimeZone( 'UTC' ) );
			$day     = $instant->setTimezone( $this->tz->getBusinessTimezone() )->format( 'Y-m-d' );
		} catch ( \Exception $e ) {
			return null;
		}

		return $day >= $this->startDate && $day <= $this->endDate ? $day : null;
	}

	/**
	 * A day whose midnight is in a DST gap starts at the first valid instant (PHP rolls the wall time forward).
	 *
	 * @since 1.0.0
	 *
	 * @param string $date Business-local date, Y-m-d.
	 * @return string
	 */
	private function dayStartUtc( string $date ): string {
		$start = $this->tz->parseWallTime( $date, '00:00:00' )
			?? new DateTimeImmutable( $date . ' 00:00:00', $this->tz->getBusinessTimezone() );

		return $start->setTimezone( new DateTimeZone( 'UTC' ) )->format( 'Y-m-d H:i:s' );
	}

	/**
	 * Read a Y-m-d date.
	 *
	 * @since 1.0.0
	 *
	 * @param string $date Business-local date, Y-m-d.
	 * @return DateTimeImmutable
	 */
	private static function parseDate( string $date ): DateTimeImmutable {
		$parsed = DateTimeImmutable::createFromFormat( '!Y-m-d', $date, new DateTimeZone( 'UTC' ) );

		if ( $parsed === false || $parsed->format( 'Y-m-d' ) !== $date ) {
			throw new InvalidArgumentException( self::INVALID_DATE ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal constant, translated by DashboardService.
		}

		return $parsed;
	}
}
