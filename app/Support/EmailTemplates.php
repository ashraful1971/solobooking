<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Option;

/**
 * The owner-editable subject and message of the four customer emails. An empty
 * saved value means the built-in default, so translations keep applying.
 *
 * @since 1.0.0
 */
final class EmailTemplates {

	/**
	 * Sent when a booking is made.
	 *
	 * @since 1.0.0
	 */
	public const CONFIRMATION = 'confirmation';

	/**
	 * Sent before the appointment.
	 *
	 * @since 1.0.0
	 */
	public const REMINDER = 'reminder';

	/**
	 * Sent when the time changes.
	 *
	 * @since 1.0.0
	 */
	public const RESCHEDULE = 'reschedule';

	/**
	 * Sent when the booking is cancelled.
	 *
	 * @since 1.0.0
	 */
	public const CANCELLATION = 'cancellation';

	/**
	 * Every kind of email.
	 *
	 * @since 1.0.0
	 */
	public const KINDS = [ self::CONFIRMATION, self::REMINDER, self::RESCHEDULE, self::CANCELLATION ];

	/**
	 * Placeholders the owner can use.
	 *
	 * @since 1.0.0
	 */
	public const PLACEHOLDERS = [ 'customer_name', 'service', 'business_name', 'date_time' ];

	/**
	 * Get the names of the settings that hold the owner's own texts.
	 *
	 * @since 1.0.0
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

	/**
	 * Get the default texts of every kind.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string, array{subject: string, message: string}>
	 */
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

	/**
	 * Get the subject with its placeholders filled.
	 *
	 * @since 1.0.0
	 *
	 * @param string                $kind One of EmailTemplates::KINDS.
	 * @param array<string, string> $vars placeholder name => value
	 * @return string
	 */
	public static function subject( string $kind, array $vars ): string {
		return self::replace( self::text( $kind, 'subject' ), $vars );
	}

	/**
	 * Plain text: the caller escapes it.
	 *
	 * @since 1.0.0
	 *
	 * @param string                $kind One of EmailTemplates::KINDS.
	 * @param array<string, string> $vars placeholder name => value
	 * @return string
	 */
	public static function message( string $kind, array $vars ): string {
		return self::replace( self::text( $kind, 'message' ), $vars );
	}

	/**
	 * Fill placeholders.
	 *
	 * @since 1.0.0
	 *
	 * @param string                $text Text with placeholders.
	 * @param array<string, string> $vars placeholder name => value
	 * @return string
	 */
	public static function replace( string $text, array $vars ): string {
		$pairs = [];
		foreach ( $vars as $name => $value ) {
			$pairs[ '{' . $name . '}' ] = $value;
		}

		return strtr( $text, $pairs );
	}

	/**
	 * Get the owner's text, else the default.
	 *
	 * @since 1.0.0
	 *
	 * @param string $kind  One of EmailTemplates::KINDS.
	 * @param string $field `subject` or `message`.
	 * @return string
	 */
	private static function text( string $kind, string $field ): string {
		$saved = trim( (string) Option::get( "email_{$kind}_{$field}" ) );

		return $saved !== '' ? $saved : self::defaults()[ $kind ][ $field ];
	}
}
