<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\View;
use Techimium\SoloBooking\Support\BusinessProfile;
use Techimium\SoloBooking\Support\Ics;
use Techimium\SoloBooking\Support\Money;

/**
 * Builds and sends the booking emails: the owner alert, and the customer's
 * confirmation, cancellation, reschedule and reminder. Times are shown in the
 * business's timezone, plus the customer's own when it differs.
 */
class BookingMailer {

	private ManageLinks $links;

	public function __construct( ManageLinks $links ) {
		$this->links = $links;
	}

	public function notify( object $booking ): void {
		if ( empty( $booking->email ) ) {
			return;
		}

		$service = $this->serviceName( $booking );
		$amount  = Money::format( (int) $booking->amount, Option::get( 'currency' ) ?: 'USD' );
		$ics     = $this->writeIcs( $booking, $service );

		try {
			$this->notifyAdmin( $booking, $service, $amount, $ics );

			// Stored as the string 'true'/'false'; default (unset) is on.
			if ( Option::get( 'notif_new_booking' ) !== 'false' ) {
				$this->notifyCustomer( $booking, $service, $amount, $ics );
			}
		} finally {
			if ( null !== $ics && file_exists( $ics ) ) {
				wp_delete_file( $ics );
			}
		}
	}

	private function notifyAdmin( object $booking, string $service, string $amount, ?string $ics ): void {
		$body = View::render(
			'emails.admin_booking_notification',
			array(
				'booking' => $booking,
				'service' => $service,
				'amount'  => $amount,
			)
		);

		$this->sendMail(
			get_option( 'admin_email' ),
			/* translators: %s: customer name */
			sprintf( __( '[Solo Booking] New booking from %s', 'solo-booking' ), $booking->name ),
			$body,
			$this->headers( $booking->email ),
			$this->attachments( $ics )
		);
	}

	private function notifyCustomer( object $booking, string $service, string $amount, ?string $ics ): void {
		$body = View::render(
			'emails.booking_confirmed',
			array(
				'booking'   => $booking,
				'service'   => $service,
				'amount'    => $amount,
				'when'      => $this->whenRows( $booking ),
				'manageUrl' => $this->manageUrl( $booking ),
				'business'  => BusinessProfile::name(),
				'contact'   => BusinessProfile::email(),
			)
		);

		$this->sendMail(
			$booking->email,
			__( 'Your booking is confirmed', 'solo-booking' ),
			$body,
			$this->headers( BusinessProfile::email() ),
			$this->attachments( $ics )
		);
	}

	/** Confirmation to the customer only, even when the owner switched the automatic one off. */
	public function notifyCustomerOnly( object $booking ): void {
		$service = $this->serviceName( $booking );
		$amount  = Money::format( (int) $booking->amount, Option::get( 'currency' ) ?: 'USD' );

		$this->withIcs(
			$booking,
			$service,
			function ( ?string $ics ) use ( $booking, $service, $amount ) {
				$this->notifyCustomer( $booking, $service, $amount, $ics );
			}
		);
	}

	public function sendCancelled( object $booking, bool $byCustomer ): void {
		$service = $this->serviceName( $booking );

		if ( ! empty( $booking->email ) ) {
			$this->sendUpdate(
				$booking->email,
				__( 'Your booking has been cancelled', 'solo-booking' ),
				__( 'Booking cancelled', 'solo-booking' ),
				array(
					/* translators: %s: customer name */
					sprintf( __( 'Hi %s,', 'solo-booking' ), $booking->name ),
					__( 'Your booking has been cancelled. Here is what was booked:', 'solo-booking' ),
				),
				$booking,
				$service,
				null,
				__( 'If this was a mistake or you would like to book again, just reply to this email.', 'solo-booking' ),
				array(),
				BusinessProfile::email()
			);
		}

		if ( $byCustomer ) {
			$this->sendUpdate(
				(string) get_option( 'admin_email' ),
				/* translators: %s: customer name */
				sprintf( __( '[Solo Booking] %s cancelled their booking', 'solo-booking' ), $booking->name ),
				__( 'Booking cancelled by customer', 'solo-booking' ),
				array(
					/* translators: %s: customer name */
					sprintf( __( '%s cancelled their booking. The time is free again.', 'solo-booking' ), $booking->name ),
				),
				$booking,
				$service,
				null,
				'',
				array( __( 'Email', 'solo-booking' ) => (string) $booking->email ),
				(string) $booking->email
			);
		}
	}

	public function sendRescheduled( object $booking ): void {
		if ( empty( $booking->email ) ) {
			return;
		}

		$service = $this->serviceName( $booking );

		$this->withIcs(
			$booking,
			$service,
			function ( ?string $ics ) use ( $booking, $service ) {
				$this->sendUpdate(
					$booking->email,
					__( 'Your booking has a new time', 'solo-booking' ),
					__( 'Booking time changed', 'solo-booking' ),
					array(
						/* translators: %s: customer name */
						sprintf( __( 'Hi %s,', 'solo-booking' ), $booking->name ),
						__( 'Your booking has moved to a new time:', 'solo-booking' ),
					),
					$booking,
					$service,
					$this->manageUrl( $booking ),
					__( 'If this time does not work for you, just reply to this email.', 'solo-booking' ),
					array(),
					BusinessProfile::email(),
					$ics
				);
			}
		);
	}

	public function sendReminder( object $booking ): void {
		if ( empty( $booking->email ) ) {
			return;
		}

		$service = $this->serviceName( $booking );

		$this->sendUpdate(
			$booking->email,
			__( 'Reminder: your upcoming booking', 'solo-booking' ),
			__( 'See you soon', 'solo-booking' ),
			array(
				/* translators: %s: customer name */
				sprintf( __( 'Hi %s,', 'solo-booking' ), $booking->name ),
				__( 'This is a friendly reminder about your upcoming booking:', 'solo-booking' ),
			),
			$booking,
			$service,
			$this->manageUrl( $booking ),
			__( 'Need to change plans? Use the link above or reply to this email.', 'solo-booking' ),
			array(),
			BusinessProfile::email()
		);
	}

	/**
	 * @param string[]              $intro
	 * @param array<string, string> $extraRows
	 */
	private function sendUpdate( string $to, string $subject, string $heading, array $intro, object $booking, string $service, ?string $manageUrl, string $outro, array $extraRows, string $replyTo, ?string $ics = null ): void {
		$rows = array();
		if ( '' !== $service ) {
			$rows[ __( 'Service', 'solo-booking' ) ] = $service;
		}
		$rows = array_merge( $rows, $this->whenRows( $booking ), $extraRows );

		$body = View::render(
			'emails.booking_update',
			array(
				'heading'   => $heading,
				'intro'     => $intro,
				'rows'      => $rows,
				'manageUrl' => $manageUrl,
				'outro'     => $outro,
				'business'  => BusinessProfile::name(),
				'contact'   => BusinessProfile::email(),
			)
		);

		$this->sendMail( $to, $subject, $body, $this->headers( $replyTo ), $this->attachments( $ics ) );
	}

	/** @return array<string, string> label => value, in the business timezone and (when different) the customer's. */
	private function whenRows( object $booking ): array {
		$utc      = new DateTimeZone( 'UTC' );
		$start    = ( new DateTimeImmutable( (string) $booking->start_utc, $utc ) )->getTimestamp();
		$end      = ( new DateTimeImmutable( (string) $booking->end_utc, $utc ) )->getTimestamp();
		$format   = get_option( 'date_format' ) . ' ' . get_option( 'time_format' );
		$timeOnly = (string) get_option( 'time_format' );
		$business = $this->zone( (string) $booking->business_tz );
		$customer = '' !== (string) $booking->customer_tz ? $this->zone( (string) $booking->customer_tz ) : null;

		$rows = array(
			__( 'Date & Time', 'solo-booking' ) => sprintf( '%s - %s (%s)', wp_date( $format, $start, $business ), wp_date( $timeOnly, $end, $business ), $business->getName() ),
		);

		if ( $customer && $customer->getName() !== $business->getName() ) {
			$rows[ __( 'Your local time', 'solo-booking' ) ] = sprintf( '%s - %s (%s)', wp_date( $format, $start, $customer ), wp_date( $timeOnly, $end, $customer ), $customer->getName() );
		}

		return $rows;
	}

	private function zone( string $name ): DateTimeZone {
		try {
			return new DateTimeZone( $name );
		} catch ( \Exception $e ) {
			return new DateTimeZone( 'UTC' );
		}
	}

	private function manageUrl( object $booking ): ?string {
		return $booking instanceof \Techimium\SoloBooking\App\Models\Booking ? $this->links->url( $booking ) : null;
	}

	private function withIcs( object $booking, string $service, callable $send ): void {
		$ics = $this->writeIcs( $booking, $service );

		try {
			$send( $ics );
		} finally {
			if ( null !== $ics && file_exists( $ics ) ) {
				wp_delete_file( $ics );
			}
		}
	}

	/**
	 * wp_mail with the From address/name overridden for this send only, so the
	 * plugin never hijacks the From of other site email.
	 */
	private function sendMail( string $to, string $subject, string $body, array $headers, array $attachments ): void {
		$fromAddress = static function () {
			return get_option( 'admin_email' );
		};
		$fromName    = static function () {
			return get_bloginfo( 'name' );
		};

		add_filter( 'wp_mail_from', $fromAddress );
		add_filter( 'wp_mail_from_name', $fromName );

		wp_mail( $to, $subject, $body, $headers, $attachments );

		remove_filter( 'wp_mail_from', $fromAddress );
		remove_filter( 'wp_mail_from_name', $fromName );
	}

	private function serviceName( object $booking ): string {
		if ( empty( $booking->booking_type_id ) ) {
			return '';
		}

		$type = BookingType::query()->find( (int) $booking->booking_type_id );

		return $type ? (string) $type->name : '';
	}

	/** Write the invite to a temp .ics file for attachment; null if not time-bound yet. */
	private function writeIcs( object $booking, string $service ): ?string {
		if ( empty( $booking->start_utc ) || empty( $booking->end_utc ) ) {
			return null;
		}

		$host = wp_parse_url( get_site_url(), PHP_URL_HOST );
		$ics  = Ics::forBooking(
			$booking,
			$service,
			(string) get_bloginfo( 'name' ),
			is_string( $host ) ? $host : 'solo-booking',
			(string) get_option( 'admin_email' )
		);

		$path = trailingslashit( get_temp_dir() ) . 'solo-booking-' . (int) $booking->id . '-' . wp_generate_password( 8, false ) . '.ics';

		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- transient .ics in the system temp dir
		return false !== file_put_contents( $path, $ics ) ? $path : null;
	}

	private function attachments( ?string $ics ): array {
		return null !== $ics ? array( $ics ) : array();
	}

	private function headers( string $replyTo = '' ): array {
		$headers = array( 'Content-Type: text/html; charset=UTF-8' );
		if ( '' !== $replyTo ) {
			$headers[] = "Reply-To: {$replyTo}";
		}

		return $headers;
	}
}
