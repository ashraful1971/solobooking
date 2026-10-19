<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\View;
use Techimium\SoloBooking\Support\Ics;
use Techimium\SoloBooking\Support\Money;

/**
 * Builds and sends the two booking emails — the owner alert and the customer
 * confirmation — each carrying the service name, a currency-formatted amount,
 * and an .ics "add to calendar" invite.
 */
class BookingMailer {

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
		$replyTo = Option::get( 'reply_to_email' ) ?: get_option( 'admin_email' );
		$body    = View::render(
			'emails.booking_confirmed',
			array(
				'booking' => $booking,
				'service' => $service,
				'amount'  => $amount,
			)
		);

		$this->sendMail(
			$booking->email,
			__( 'Your booking is confirmed', 'solo-booking' ),
			$body,
			$this->headers( $replyTo ),
			$this->attachments( $ics )
		);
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
