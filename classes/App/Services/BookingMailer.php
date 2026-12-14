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
use Techimium\SoloBooking\Support\EmailTemplates;
use Techimium\SoloBooking\Support\Ics;
use Techimium\SoloBooking\Support\Money;

/**
 * Builds and sends the booking emails: the owner alert, and the customer's
 * confirmation, cancellation, reschedule and reminder. Times are shown in the
 * business's timezone, plus the customer's own when it differs.
 */
class BookingMailer {

	private ManageLinks $links;
	private BookingPage $page;

	public function __construct( ManageLinks $links, BookingPage $page ) {
		$this->links = $links;
		$this->page  = $page;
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
		$vars = $this->placeholders( $booking, $service );
		$body = View::render(
			'emails.booking_confirmed',
			array(
				'booking'   => $booking,
				'message'   => EmailTemplates::message( EmailTemplates::CONFIRMATION, $vars ),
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
			EmailTemplates::subject( EmailTemplates::CONFIRMATION, $vars ),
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

		if ( ! empty( $booking->email ) && ! $this->hasStarted( $booking ) ) {
			$vars = $this->placeholders( $booking, $service );
			$this->sendUpdate(
				$booking->email,
				EmailTemplates::subject( EmailTemplates::CANCELLATION, $vars ),
				__( 'Booking cancelled', 'solo-booking' ),
				array( EmailTemplates::message( EmailTemplates::CANCELLATION, $vars ) ),
				$booking,
				$service,
				null,
				__( 'If this was a mistake or you would like to book again, just reply to this email.', 'solo-booking' ),
				array(),
				BusinessProfile::email()
			);
		}

		if ( $byCustomer ) {
			$intro = array(
				/* translators: %s: customer name */
				sprintf( __( '%s cancelled their booking. The time is free again.', 'solo-booking' ), $booking->name ),
			);
			$rows  = array( __( 'Email', 'solo-booking' ) => (string) $booking->email );

			if ( (int) $booking->paid_amount > 0 ) {
				$paid                                   = Money::format( (int) $booking->paid_amount, Option::get( 'currency' ) ?: 'USD' );
				$rows[ __( 'Deposit paid', 'solo-booking' ) ] = $paid;
				/* translators: %s: formatted amount */
				$intro[] = sprintf( __( 'They had paid a deposit of %s, which needs to be refunded if you are refunding it.', 'solo-booking' ), $paid );
			}

			$this->sendUpdate(
				(string) get_option( 'admin_email' ),
				/* translators: %s: customer name */
				sprintf( __( '[Solo Booking] %s cancelled their booking', 'solo-booking' ), $booking->name ),
				__( 'Booking cancelled by customer', 'solo-booking' ),
				$intro,
				$booking,
				$service,
				null,
				'',
				$rows,
				(string) $booking->email
			);
		}
	}

	/**
	 * A card payment succeeded for a booking that could not be approved: tell the
	 * owner to refund it in Stripe, and the customer that the business will.
	 */
	public function sendPaymentConflict( object $booking, int $paidAmount ): void {
		$service  = $this->serviceName( $booking );
		$amount   = Money::format( $paidAmount, Option::get( 'currency' ) ?: 'USD' );
		$business = BusinessProfile::name();

		$this->sendUpdate(
			(string) get_option( 'admin_email' ),
			/* translators: %s: customer name */
			sprintf( __( '[Solo Booking] Action needed: refund %s', 'solo-booking' ), $booking->name ),
			__( 'A paid booking could not be confirmed', 'solo-booking' ),
			array(
				/* translators: 1: customer name, 2: formatted amount */
				sprintf( __( '%1$s paid %2$s by card, but the booking could not be confirmed: its time was no longer available, or the booking had been cancelled or expired.', 'solo-booking' ), $booking->name, $amount ),
				__( 'Please refund the payment in your Stripe dashboard and contact the customer.', 'solo-booking' ),
			),
			$booking,
			$service,
			null,
			'',
			array(
				__( 'Customer', 'solo-booking' ) => (string) $booking->name,
				__( 'Email', 'solo-booking' )    => (string) $booking->email,
				__( 'Phone', 'solo-booking' )    => (string) $booking->phone,
				__( 'Paid', 'solo-booking' )     => $amount,
			),
			(string) $booking->email
		);

		if ( empty( $booking->email ) ) {
			return;
		}

		$this->sendUpdate(
			$booking->email,
			__( 'We could not confirm your booking', 'solo-booking' ),
			__( 'Booking not confirmed', 'solo-booking' ),
			array(
				/* translators: %s: customer name */
				sprintf( __( 'Hi %s,', 'solo-booking' ), $booking->name ),
				/* translators: 1: business name, 2: formatted amount */
				sprintf( __( 'We are very sorry: your payment of %2$s was received, but we could not confirm your booking with %1$s: the time was no longer available, or the booking had already been cancelled.', 'solo-booking' ), $business, $amount ),
				__( 'Your payment will be refunded by the business. Please choose another time below.', 'solo-booking' ),
			),
			$booking,
			$service,
			$this->page->url(),
			__( 'If you have any questions, just reply to this email.', 'solo-booking' ),
			array(),
			BusinessProfile::email(),
			null,
			__( 'Book another time:', 'solo-booking' )
		);
	}

	public function sendRescheduled( object $booking ): void {
		if ( empty( $booking->email ) ) {
			return;
		}

		$service = $this->serviceName( $booking );
		$vars    = $this->placeholders( $booking, $service );

		$this->withIcs(
			$booking,
			$service,
			function ( ?string $ics ) use ( $booking, $service, $vars ) {
				$this->sendUpdate(
					$booking->email,
					EmailTemplates::subject( EmailTemplates::RESCHEDULE, $vars ),
					__( 'Booking time changed', 'solo-booking' ),
					array( EmailTemplates::message( EmailTemplates::RESCHEDULE, $vars ) ),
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
		$vars    = $this->placeholders( $booking, $service );

		$this->sendUpdate(
			$booking->email,
			EmailTemplates::subject( EmailTemplates::REMINDER, $vars ),
			__( 'See you soon', 'solo-booking' ),
			array( EmailTemplates::message( EmailTemplates::REMINDER, $vars ) ),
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
	private function sendUpdate( string $to, string $subject, string $heading, array $intro, object $booking, string $service, ?string $manageUrl, string $outro, array $extraRows, string $replyTo, ?string $ics = null, ?string $linkLabel = null ): void {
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
				'linkLabel' => $linkLabel ?? __( 'Manage or cancel your booking:', 'solo-booking' ),
				'outro'     => $outro,
				'business'  => BusinessProfile::name(),
				'contact'   => BusinessProfile::email(),
			)
		);

		$this->sendMail( $to, $subject, $body, $this->headers( $replyTo ), $this->attachments( $ics ) );
	}

	/** @return array<string, string> placeholder name => value */
	private function placeholders( object $booking, string $service ): array {
		return array(
			'customer_name' => (string) $booking->name,
			'service'       => $service,
			'business_name' => BusinessProfile::name(),
			'date_time'     => (string) current( $this->whenRows( $booking ) ),
		);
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

	private function hasStarted( object $booking ): bool {
		return strtotime( (string) $booking->start_utc . ' UTC' ) < time();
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
			(string) get_option( 'admin_email' ),
			/* translators: 1: customer name, 2: business name */
			sprintf( __( 'Booking for %1$s with %2$s.', 'solo-booking' ), (string) $booking->name, (string) get_bloginfo( 'name' ) )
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
