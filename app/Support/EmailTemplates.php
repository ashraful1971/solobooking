<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Option;

/**
 * The owner-editable subject and message of the four customer emails. An empty
 * saved value means the built-in default, so translations keep applying.
 */
final class EmailTemplates {

	public const CONFIRMATION = 'confirmation';
	public const REMINDER     = 'reminder';
	public const RESCHEDULE   = 'reschedule';
	public const CANCELLATION = 'cancellation';

	public const KINDS = array( self::CONFIRMATION, self::REMINDER, self::RESCHEDULE, self::CANCELLATION );

	public const PLACEHOLDERS = array( 'customer_name', 'service', 'business_name', 'date_time' );

	/** @return array<string, array{subject: string, message: string}> */
	public static function defaults(): array {
		return array(
			self::CONFIRMATION => array(
				'subject' => __( 'Your booking is confirmed', 'solo-booking' ),
				/* translators: keep {customer_name} as is: it is replaced with the client's name. */
				'message' => __( "Hi {customer_name},\n\nYour booking has been received. Here are your details:", 'solo-booking' ),
			),
			self::REMINDER     => array(
				'subject' => __( 'Reminder: your upcoming booking', 'solo-booking' ),
				/* translators: keep {customer_name} as is: it is replaced with the client's name. */
				'message' => __( "Hi {customer_name},\n\nThis is a friendly reminder about your upcoming booking:", 'solo-booking' ),
			),
			self::RESCHEDULE   => array(
				'subject' => __( 'Your booking has a new time', 'solo-booking' ),
				/* translators: keep {customer_name} as is: it is replaced with the client's name. */
				'message' => __( "Hi {customer_name},\n\nYour booking has moved to a new time:", 'solo-booking' ),
			),
			self::CANCELLATION => array(
				'subject' => __( 'Your booking has been cancelled', 'solo-booking' ),
				/* translators: keep {customer_name} as is: it is replaced with the client's name. */
				'message' => __( "Hi {customer_name},\n\nYour booking has been cancelled. Here is what was booked:", 'solo-booking' ),
			),
		);
	}

	/** @param array<string, string> $vars placeholder name => value */
	public static function subject( string $kind, array $vars ): string {
		return self::replace( self::text( $kind, 'subject' ), $vars );
	}

	/**
	 * Plain text: the caller escapes it.
	 *
	 * @param array<string, string> $vars placeholder name => value
	 */
	public static function message( string $kind, array $vars ): string {
		return self::replace( self::text( $kind, 'message' ), $vars );
	}

	/** @param array<string, string> $vars placeholder name => value */
	public static function replace( string $text, array $vars ): string {
		$pairs = array();
		foreach ( $vars as $name => $value ) {
			$pairs[ '{' . $name . '}' ] = $value;
		}

		return strtr( $text, $pairs );
	}

	private static function text( string $kind, string $field ): string {
		$saved = trim( (string) Option::get( "email_{$kind}_{$field}" ) );

		return '' !== $saved ? $saved : self::defaults()[ $kind ][ $field ];
	}
}
