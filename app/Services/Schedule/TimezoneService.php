<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Schedule;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;

/**
 * Converts between business-local time and UTC.
 *
 * @since 1.0.0
 */
class TimezoneService {

	/**
	 * The business timezone, null until it is read.
	 *
	 * @since 1.0.0
	 * @var DateTimeZone|null
	 */
	private ?DateTimeZone $businessTz;

	/**
	 * A fixed timezone may be injected (used in tests); otherwise it is resolved
	 * lazily from the saved option / WordPress setting on first use.
	 *
	 * @since 1.0.0
	 *
	 * @param DateTimeZone|null $businessTz The business timezone.
	 */
	public function __construct( ?DateTimeZone $businessTz = null ) {
		$this->businessTz = $businessTz;
	}

	/**
	 * Get the timezone the business works in.
	 *
	 * @since 1.0.0
	 *
	 * @return DateTimeZone
	 */
	public function getBusinessTimezone(): DateTimeZone {
		if ( $this->businessTz instanceof DateTimeZone ) {
			return $this->businessTz;
		}

		$name = Option::get( OptionName::BUSINESS_TIMEZONE ) ?? wp_timezone_string();

		try {
			$this->businessTz = new DateTimeZone( $name );
		} catch ( \Exception $e ) {
			$this->businessTz = new DateTimeZone( 'UTC' );
		}

		return $this->businessTz;
	}

	/**
	 * Get whose timezone visitors see: 'business' or 'customer'.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getMode(): string {
		return Option::get( OptionName::TIMEZONE_MODE ) ?? 'business';
	}

	/**
	 * Parse a wall-clock date ("Y-m-d") + time ("H:i:s") in the business timezone.
	 *
	 * Returns null when that wall time does not exist because it falls inside a
	 * spring-forward DST gap. PHP would silently roll such a time forward; we
	 * detect it by the formatted result drifting from the requested input.
	 *
	 * @since 1.0.0
	 *
	 * @param string $date Business-local date, Y-m-d.
	 * @param string $time Time of day, H:i or H:i:s.
	 * @return DateTimeImmutable|null
	 */
	public function parseWallTime( string $date, string $time ): ?DateTimeImmutable {
		$tz = $this->getBusinessTimezone();
		$dt = DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', "$date $time", $tz );

		if ( false === $dt || $dt->format( 'Y-m-d H:i:s' ) !== "$date $time" ) {
			return null;
		}

		return $dt;
	}

	/**
	 * Business-local rendering of a UTC `Y-m-d H:i:s` string, or null when it cannot be parsed.
	 *
	 * @since 1.0.0
	 *
	 * @param string $utc    UTC time, Y-m-d H:i:s.
	 * @param string $format Date format.
	 * @return string|null
	 */
	public function utcToLocal( string $utc, string $format = 'Y-m-d H:i:s' ): ?string {
		$instant = DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', $utc, new DateTimeZone( 'UTC' ) );

		if ( false === $instant || $instant->format( 'Y-m-d H:i:s' ) !== $utc ) {
			return null;
		}

		return $instant->setTimezone( $this->getBusinessTimezone() )->format( $format );
	}

	/**
	 * Parse a business-timezone wall time straight to UTC. Null on a non-existent
	 * (DST gap) wall time.
	 *
	 * @since 1.0.0
	 *
	 * @param string $date Business-local date, Y-m-d.
	 * @param string $time Time of day, H:i or H:i:s.
	 * @return DateTimeImmutable|null
	 */
	public function toUtc( string $date, string $time ): ?DateTimeImmutable {
		$dt = $this->parseWallTime( $date, $time );

		return null === $dt ? null : $dt->setTimezone( new DateTimeZone( 'UTC' ) );
	}

	/**
	 * Split a UTC interval into per-business-local-day wall-time ranges:
	 * ['Y-m-d' => [[startWall, endWall], ...]]. A segment running to local midnight
	 * is marked with an end of "24:00:00" so wall-time comparisons treat it as
	 * end-of-day. Used to project blocks / busy events onto the slot grid.
	 *
	 * @since 1.0.0
	 *
	 * @param string $startUtc Start in UTC, Y-m-d H:i:s.
	 * @param string $endUtc   End in UTC, Y-m-d H:i:s.
	 * @return array
	 */
	public function splitToLocalDays( string $startUtc, string $endUtc ): array {
		$utc   = new DateTimeZone( 'UTC' );
		$tz    = $this->getBusinessTimezone();
		$start = ( new DateTimeImmutable( $startUtc, $utc ) )->setTimezone( $tz );
		$end   = ( new DateTimeImmutable( $endUtc, $utc ) )->setTimezone( $tz );

		if ( $end <= $start ) {
			return [];
		}

		$result = [];
		$cursor = $start;

		while ( $cursor < $end ) {
			$nextMidnight = $cursor->modify( 'midnight' )->modify( '+1 day' );
			$segmentEnd   = $end < $nextMidnight ? $end : $nextMidnight;
			$endWall      = $segmentEnd->getTimestamp() === $nextMidnight->getTimestamp()
				? '24:00:00'
				: $segmentEnd->format( 'H:i:s' );

			$result[ $cursor->format( 'Y-m-d' ) ][] = [ $cursor->format( 'H:i:s' ), $endWall ];

			$cursor = $nextMidnight;
		}

		return $result;
	}
}
