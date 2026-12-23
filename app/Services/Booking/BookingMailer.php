<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\DTOs\BookingUpdateEmail;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Settings\BookingPage;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\EmailTemplates;
use Techimium\SoloBooking\App\Support\Money;
use Techimium\SoloBooking\Core\View\View;
use Techimium\SoloBooking\Core\WordPress\Mailer;

/**
 * Builds and sends the booking emails: the owner alert, and the customer's
 * confirmation, cancellation, reschedule and reminder. Times are shown in the
 * business's timezone, plus the customer's own when it differs.
 *
 * @since 1.0.0
 */
class BookingMailer {

	/**
	 * Creates the customer's manage link.
	 *
	 * @since 1.0.0
	 * @var ManageLinks
	 */
	private ManageLinks $links;

	/**
	 * Knows where the booking form is.
	 *
	 * @since 1.0.0
	 * @var BookingPage
	 */
	private BookingPage $page;

	/**
	 * Attaches the calendar file.
	 *
	 * @since 1.0.0
	 * @var CalendarInvite
	 */
	private CalendarInvite $invite;

	/**
	 * Sends the email.
	 *
	 * @since 1.0.0
	 * @var Mailer
	 */
	private Mailer $mailer;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param ManageLinks    $links  Creates and reads manage links.
	 * @param BookingPage    $page   Finds the page with the booking form.
	 * @param CalendarInvite $invite Attaches the calendar file.
	 * @param Mailer         $mailer Sends the email.
	 */
	public function __construct( ManageLinks $links, BookingPage $page, CalendarInvite $invite, Mailer $mailer ) {
		$this->links  = $links;
		$this->page   = $page;
		$this->invite = $invite;
		$this->mailer = $mailer;
	}

	/**
	 * Tell the owner about a new booking and confirm it to the client.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return void
	 */
	public function notify( Booking $booking ): void {
		if ( empty( $booking->email ) ) {
			return;
		}

		$service = $this->serviceName( $booking );
		$amount  = $this->money( $booking->amount );

		$this->invite->attach(
			$booking,
			$service,
			function ( array $attachments ) use ( $booking, $service, $amount ) {
				$this->notifyAdmin( $booking, $service, $amount, $attachments );

				// Stored as the string 'true'/'false'; default (unset) is on.
				if ( Option::get( OptionName::NOTIF_NEW_BOOKING ) !== 'false' ) {
					$this->notifyCustomer( $booking, $service, $amount, $attachments );
				}
			}
		);
	}

	/**
	 * Tell the owner about a new booking.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking     The booking.
	 * @param string  $service     Name of the booked service, '' when it no longer exists.
	 * @param string  $amount      Formatted amount.
	 * @param array   $attachments Paths of files to attach.
	 * @return void
	 */
	private function notifyAdmin( Booking $booking, string $service, string $amount, array $attachments ): void {
		$body = View::render(
			'emails.admin_booking_notification',
			[
				'booking' => $booking,
				'service' => $service,
				'amount'  => $amount,
			]
		);

		$this->mailer->send(
			(string) get_option( 'admin_email' ),
			/* translators: %s: customer name */
			sprintf( __( '[Solo Booking] New booking from %s', 'solo-booking' ), $booking->name ),
			$body,
			$booking->email,
			$attachments
		);
	}

	/**
	 * Confirm a booking to the client.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking     The booking.
	 * @param string  $service     Name of the booked service, '' when it no longer exists.
	 * @param string  $amount      Formatted amount.
	 * @param array   $attachments Paths of files to attach.
	 * @return void
	 */
	private function notifyCustomer( Booking $booking, string $service, string $amount, array $attachments ): void {
		$vars = $this->placeholders( $booking, $service );
		$body = View::render(
			'emails.booking_confirmed',
			[
				'booking'   => $booking,
				'message'   => EmailTemplates::message( EmailTemplates::CONFIRMATION, $vars ),
				'service'   => $service,
				'amount'    => $amount,
				'when'      => $this->whenRows( $booking ),
				'manageUrl' => $this->manageUrl( $booking ),
				'business'  => BusinessProfile::name(),
				'contact'   => BusinessProfile::email(),
			]
		);

		$this->mailer->send(
			$booking->email,
			EmailTemplates::subject( EmailTemplates::CONFIRMATION, $vars ),
			$body,
			BusinessProfile::email(),
			$attachments
		);
	}

	/**
	 * Confirm a booking to the client only, even when the owner switched the automatic email off.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return void
	 */
	public function notifyCustomerOnly( Booking $booking ): void {
		$service = $this->serviceName( $booking );
		$amount  = $this->money( $booking->amount );

		$this->invite->attach(
			$booking,
			$service,
			function ( array $attachments ) use ( $booking, $service, $amount ) {
				$this->notifyCustomer( $booking, $service, $amount, $attachments );
			}
		);
	}

	/**
	 * Tell the client a booking was cancelled, and the owner when the client did it.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking    The booking.
	 * @param bool    $byCustomer Whether the customer cancelled it themselves.
	 * @return void
	 */
	public function sendCancelled( Booking $booking, bool $byCustomer ): void {
		$service = $this->serviceName( $booking );

		if ( ! empty( $booking->email ) && ! $this->hasStarted( $booking ) ) {
			$vars  = $this->placeholders( $booking, $service );
			$email = new BookingUpdateEmail(
				$booking->email,
				EmailTemplates::subject( EmailTemplates::CANCELLATION, $vars ),
				__( 'Booking cancelled', 'solo-booking' ),
				[ EmailTemplates::message( EmailTemplates::CANCELLATION, $vars ) ],
				BusinessProfile::email()
			);

			$email->outro = __( 'If this was a mistake or you would like to book again, just reply to this email.', 'solo-booking' );

			$this->sendUpdate( $email, $booking, $service );
		}

		if ( $byCustomer ) {
			$intro = [
				/* translators: %s: customer name */
				sprintf( __( '%s cancelled their booking. The time is free again.', 'solo-booking' ), $booking->name ),
			];
			$rows  = [ __( 'Email', 'solo-booking' ) => $booking->email ];

			if ( $booking->paid_amount > 0 ) {
				$paid = $this->money( $booking->paid_amount );
				$rows[ __( 'Deposit paid', 'solo-booking' ) ] = $paid;
				/* translators: %s: formatted amount */
				$intro[] = sprintf( __( 'They had paid a deposit of %s, which needs to be refunded if you are refunding it.', 'solo-booking' ), $paid );
			}

			$email = new BookingUpdateEmail(
				(string) get_option( 'admin_email' ),
				/* translators: %s: customer name */
				sprintf( __( '[Solo Booking] %s cancelled their booking', 'solo-booking' ), $booking->name ),
				__( 'Booking cancelled by customer', 'solo-booking' ),
				$intro,
				$booking->email
			);

			$email->rows = $rows;

			$this->sendUpdate( $email, $booking, $service );
		}
	}

	/**
	 * A card payment succeeded for a booking that could not be approved: tell the
	 * owner to refund it in Stripe, and the customer that the business will.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking    The booking.
	 * @param int     $paidAmount Amount paid, in minor units.
	 * @return void
	 */
	public function sendPaymentConflict( Booking $booking, int $paidAmount ): void {
		$service  = $this->serviceName( $booking );
		$amount   = $this->money( $paidAmount );
		$business = BusinessProfile::name();

		$email = new BookingUpdateEmail(
			(string) get_option( 'admin_email' ),
			/* translators: %s: customer name */
			sprintf( __( '[Solo Booking] Action needed: refund %s', 'solo-booking' ), $booking->name ),
			__( 'A paid booking could not be confirmed', 'solo-booking' ),
			[
				/* translators: 1: customer name, 2: formatted amount */
				sprintf( __( '%1$s paid %2$s by card, but the booking could not be confirmed: its time was no longer available, or the booking had been cancelled or expired.', 'solo-booking' ), $booking->name, $amount ),
				__( 'Please refund the payment in your Stripe dashboard and contact the customer.', 'solo-booking' ),
			],
			$booking->email
		);

		$email->rows = [
			__( 'Customer', 'solo-booking' ) => $booking->name,
			__( 'Email', 'solo-booking' )    => $booking->email,
			__( 'Phone', 'solo-booking' )    => $booking->phone,
			__( 'Paid', 'solo-booking' )     => $amount,
		];

		$this->sendUpdate( $email, $booking, $service );

		if ( empty( $booking->email ) ) {
			return;
		}

		$email = new BookingUpdateEmail(
			$booking->email,
			__( 'We could not confirm your booking', 'solo-booking' ),
			__( 'Booking not confirmed', 'solo-booking' ),
			[
				/* translators: %s: customer name */
				sprintf( __( 'Hi %s,', 'solo-booking' ), $booking->name ),
				/* translators: 1: business name, 2: formatted amount */
				sprintf( __( 'We are very sorry: your payment of %2$s was received, but we could not confirm your booking with %1$s: the time was no longer available, or the booking had already been cancelled.', 'solo-booking' ), $business, $amount ),
				__( 'Your payment will be refunded by the business. Please choose another time below.', 'solo-booking' ),
			],
			BusinessProfile::email()
		);

		$email->outro     = __( 'If you have any questions, just reply to this email.', 'solo-booking' );
		$email->linkUrl   = $this->page->url();
		$email->linkLabel = __( 'Book another time:', 'solo-booking' );

		$this->sendUpdate( $email, $booking, $service );
	}

	/**
	 * Tell the owner that a client disputed a card payment.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @param int     $amount  Disputed amount, in minor units.
	 * @return void
	 */
	public function sendDisputeOpened( Booking $booking, int $amount ): void {
		$disputed = $this->money( $amount );

		$email = new BookingUpdateEmail(
			(string) get_option( 'admin_email' ),
			/* translators: %s: customer name */
			sprintf( __( '[Solo Booking] Action needed: %s disputed a payment', 'solo-booking' ), $booking->name ),
			__( 'A card payment was disputed', 'solo-booking' ),
			[
				/* translators: 1: customer name, 2: formatted amount */
				sprintf( __( '%1$s asked their bank to reverse a card payment of %2$s. Stripe holds the amount until the dispute is decided.', 'solo-booking' ), $booking->name, $disputed ),
				__( 'Answer the dispute in your Stripe dashboard before its deadline: without an answer the money goes back to the customer.', 'solo-booking' ),
			],
			$booking->email
		);

		$email->rows = [
			__( 'Customer', 'solo-booking' ) => $booking->name,
			__( 'Email', 'solo-booking' )    => $booking->email,
			__( 'Phone', 'solo-booking' )    => $booking->phone,
			__( 'Disputed', 'solo-booking' ) => $disputed,
		];

		$this->sendUpdate( $email, $booking, $this->serviceName( $booking ) );
	}

	/**
	 * Tell the client about a new time.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return void
	 */
	public function sendRescheduled( Booking $booking ): void {
		if ( empty( $booking->email ) ) {
			return;
		}

		$service = $this->serviceName( $booking );
		$vars    = $this->placeholders( $booking, $service );

		$this->invite->attach(
			$booking,
			$service,
			function ( array $attachments ) use ( $booking, $service, $vars ) {
				$email = new BookingUpdateEmail(
					$booking->email,
					EmailTemplates::subject( EmailTemplates::RESCHEDULE, $vars ),
					__( 'Booking time changed', 'solo-booking' ),
					[ EmailTemplates::message( EmailTemplates::RESCHEDULE, $vars ) ],
					BusinessProfile::email()
				);

				$email->outro       = __( 'If this time does not work for you, just reply to this email.', 'solo-booking' );
				$email->linkUrl     = $this->manageUrl( $booking );
				$email->attachments = $attachments;

				$this->sendUpdate( $email, $booking, $service );
			}
		);
	}

	/**
	 * Remind the client of a booking.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return void
	 */
	public function sendReminder( Booking $booking ): void {
		if ( empty( $booking->email ) ) {
			return;
		}

		$service = $this->serviceName( $booking );
		$vars    = $this->placeholders( $booking, $service );

		$email = new BookingUpdateEmail(
			$booking->email,
			EmailTemplates::subject( EmailTemplates::REMINDER, $vars ),
			__( 'See you soon', 'solo-booking' ),
			[ EmailTemplates::message( EmailTemplates::REMINDER, $vars ) ],
			BusinessProfile::email()
		);

		$email->outro   = __( 'Need to change plans? Use the link above or reply to this email.', 'solo-booking' );
		$email->linkUrl = $this->manageUrl( $booking );

		$this->sendUpdate( $email, $booking, $service );
	}

	/**
	 * Get the values for the placeholders in the owner's texts.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @param string  $service Name of the booked service, '' when it no longer exists.
	 * @return array<string, string> placeholder name => value
	 */
	private function placeholders( Booking $booking, string $service ): array {
		return [
			'customer_name' => $booking->name,
			'service'       => $service,
			'business_name' => BusinessProfile::name(),
			'date_time'     => (string) current( $this->whenRows( $booking ) ),
		];
	}

	/**
	 * Get the time in the business timezone and, when different, the client's.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return array<string, string> label => value, in the business timezone and (when different) the customer's.
	 */
	private function whenRows( Booking $booking ): array {
		$utc      = new DateTimeZone( 'UTC' );
		$start    = ( new DateTimeImmutable( $booking->start_utc, $utc ) )->getTimestamp();
		$end      = ( new DateTimeImmutable( $booking->end_utc, $utc ) )->getTimestamp();
		$format   = get_option( 'date_format' ) . ' ' . get_option( 'time_format' );
		$timeOnly = (string) get_option( 'time_format' );
		$business = $this->zone( $booking->business_tz );
		$customer = (string) $booking->customer_tz !== '' ? $this->zone( (string) $booking->customer_tz ) : null;

		$rows = [
			__( 'Date & Time', 'solo-booking' ) => sprintf( '%s - %s (%s)', wp_date( $format, $start, $business ), wp_date( $timeOnly, $end, $business ), $business->getName() ),
		];

		if ( $customer && $customer->getName() !== $business->getName() ) {
			$rows[ __( 'Your local time', 'solo-booking' ) ] = sprintf( '%s - %s (%s)', wp_date( $format, $start, $customer ), wp_date( $timeOnly, $end, $customer ), $customer->getName() );
		}

		return $rows;
	}

	/**
	 * Check whether a booking has begun.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return bool
	 */
	private function hasStarted( Booking $booking ): bool {
		return strtotime( $booking->start_utc . ' UTC' ) < time();
	}

	/**
	 * Get a timezone, UTC when the name is unknown.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name IANA timezone name.
	 * @return DateTimeZone
	 */
	private function zone( string $name ): DateTimeZone {
		try {
			return new DateTimeZone( $name );
		} catch ( \Exception $e ) {
			return new DateTimeZone( 'UTC' );
		}
	}

	/**
	 * Get the client's manage link.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return string|null
	 */
	private function manageUrl( Booking $booking ): ?string {
		return $this->links->url( $booking );
	}

	/**
	 * Get the name of the booked service.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return string
	 */
	private function serviceName( Booking $booking ): string {
		if ( empty( $booking->booking_type_id ) ) {
			return '';
		}

		$type = BookingType::query()->find( $booking->booking_type_id );

		return $type ? $type->name : '';
	}

	/**
	 * Format an amount in the business currency.
	 *
	 * @since 1.0.0
	 *
	 * @param int $cents Amount in minor units.
	 * @return string
	 */
	private function money( int $cents ): string {
		return Money::format( $cents, BusinessProfile::currency() );
	}

	/**
	 * Render and send an update, with the booking's service and time.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingUpdateEmail $email   What the email says.
	 * @param Booking            $booking The booking.
	 * @param string             $service Name of the booked service, '' when it no longer exists.
	 * @return void
	 */
	private function sendUpdate( BookingUpdateEmail $email, Booking $booking, string $service ): void {
		$rows = [];
		if ( $service !== '' ) {
			$rows[ __( 'Service', 'solo-booking' ) ] = $service;
		}

		$body = View::render(
			'emails.booking_update',
			[
				'heading'   => $email->heading,
				'intro'     => $email->intro,
				'rows'      => array_merge( $rows, $this->whenRows( $booking ), $email->rows ),
				'manageUrl' => $email->linkUrl,
				'linkLabel' => $email->linkLabel ?? __( 'Manage or cancel your booking:', 'solo-booking' ),
				'outro'     => $email->outro,
				'business'  => BusinessProfile::name(),
				'contact'   => BusinessProfile::email(),
			]
		);

		$this->mailer->send( $email->to, $email->subject, $body, $email->replyTo, $email->attachments );
	}
}
