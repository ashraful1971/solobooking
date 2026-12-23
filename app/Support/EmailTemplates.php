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

	public const KINDS = [ self::CONFIRMATION, self::REMINDER, self::RESCHEDULE, self::CANCELLATION ];

	public const PLACEHOLDERS = [ 'customer_name', 'service', 'business_name', 'date_time' ];

	/**
	 * Get the names of the settings that hold the owner's own texts.
	 *
	 * @return string[]
	 */
	public static function optionNames(): array {
		$names = [];

		foreach ( self::KINDS as $kind ) {
			$names[] = "email_{$kind}_subject";
			$names[] = "email_{$kind}_message";
		}

		return $names;
	}

	/** @return array<string, array{subject: string, message: string}> */
	public static function defaults(): array {
		return [
			self::CONFIRMATION => [
				'subject' => __( 'Your booking is confirmed', 'solo-booking' ),
				/* translators: keep {customer_name} as is: it is replaced with the client's name. */
				'message' => __( "Hi {customer_name},\n\nYour booking has been received. Here are your details:", 'solo-booking' ),
			],
			self::REMINDER     => [
				'subject' => __( 'Reminder: your upcoming booking', 'solo-booking' ),
				/* translators: keep {customer_name} as is: it is replaced with the client's name. */
				'message' => __( "Hi {customer_name},\n\nThis is a friendly reminder about your upcoming booking:", 'solo-booking' ),
			],
			self::RESCHEDULE   => [
				'subject' => __( 'Your booking has a new time', 'solo-booking' ),
				/* translators: keep {customer_name} as is: it is replaced with the client's name. */
				'message' => __( "Hi {customer_name},\n\nYour booking has moved to a new time:", 'solo-booking' ),
			],
			self::CANCELLATION => [
				'subject' => __( 'Your booking has been cancelled', 'solo-booking' ),
				/* translators: keep {customer_name} as is: it is replaced with the client's name. */
				'message' => __( "Hi {customer_name},\n\nYour booking has been cancelled. Here is what was booked:", 'solo-booking' ),
			],
		];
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
		$pairs = [];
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
