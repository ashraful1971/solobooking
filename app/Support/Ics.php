<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;

/**
 * Builds a minimal RFC 5545 VCALENDAR for a booking so the confirmation email
 * can carry an "add to calendar" invite. Pure — every environment value is
 * passed in, so it stays unit-testable without WordPress.
 *
 * @since 1.0.0
 */
final class Ics {

	/**
	 * Build the file's content.
	 *
	 * @since 1.0.0
	 *
	 * @param object $booking        Needs id, name, start_utc, end_utc (UTC "Y-m-d H:i:s").
	 * @param string $service        Booking-type name (may be empty).
	 * @param string $business       Business / site name.
	 * @param string $host           Host used to namespace the event UID.
	 * @param string $organizerEmail Owner email for ORGANIZER.
	 * @param string $description    Translated DESCRIPTION text; line breaks are kept, escaped as "\n".
	 * @return string
	 */
	public static function forBooking( object $booking, string $service, string $business, string $host, string $organizerEmail, string $description = '' ): string {
		$utc   = new DateTimeZone( 'UTC' );
		$start = new DateTimeImmutable( (string) $booking->start_utc, $utc );
		$end   = new DateTimeImmutable( (string) $booking->end_utc, $utc );
		$now   = new DateTimeImmutable( 'now', $utc );

		$title   = $service !== '' ? $service : 'Booking';
		$summary = $business !== '' ? $title . ' - ' . $business : $title;

		$lines = [
			'BEGIN:VCALENDAR',
			'VERSION:2.0',
			'PRODID:-//Solo Booking//EN',
			'CALSCALE:GREGORIAN',
			'METHOD:PUBLISH',
			'BEGIN:VEVENT',
			'UID:sb-' . (int) $booking->id . '@' . $host,
			'DTSTAMP:' . $now->format( 'Ymd\THis\Z' ),
			'DTSTART:' . $start->format( 'Ymd\THis\Z' ),
			'DTEND:' . $end->format( 'Ymd\THis\Z' ),
			'SUMMARY:' . self::escape( $summary ),
			$description !== '' ? 'DESCRIPTION:' . self::escape( $description ) : null,
			'ORGANIZER;CN=' . self::escape( $business ) . ':mailto:' . $organizerEmail,
			'STATUS:CONFIRMED',
			'END:VEVENT',
			'END:VCALENDAR',
		];

		return implode( "\r\n", array_filter( $lines, 'is_string' ) ) . "\r\n";
	}

	/**
	 * Escape text for the iCalendar format.
	 *
	 * @since 1.0.0
	 *
	 * @param string $value Text to escape.
	 * @return string
	 */
	private static function escape( string $value ): string {
		return str_replace(
			[ '\\', ';', ',', "\n" ],
			[ '\\\\', '\\;', '\\,', '\\n' ],
			str_replace( [ "\r\n", "\r" ], "\n", $value )
		);
	}
}
