<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\Actions;

use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\View;
use Techimium\SoloBooking\Hooks\BaseHook;

class SendBookingNotification extends BaseHook {

	public function get_name() {
		return 'solo_booking/booking_created';
	}

	public function get_type() {
		return static::ACTION;
	}

	public function handle( ...$args ): void {
		$booking = $args[0] ?? null;
		if ( ! $booking || empty( $booking->email ) ) {
			return;
		}

		$this->notify_admin( $booking );

		// Stored as the string 'true'/'false'; default (unset) is on.
		if ( Option::get( 'notif_new_booking' ) !== 'false' ) {
			$this->notify_customer( $booking );
		}
	}

	private function notify_admin( object $booking ): void {
		$to      = get_option( 'admin_email' );
		$subject = sprintf( '[Solo Booking] New booking from %s', $booking->name );
		$body    = View::render( 'emails.admin_booking_notification', array( 'booking' => $booking ) );
		wp_mail( $to, $subject, $body, $this->html_headers( $booking->email ) );
	}

	private function notify_customer( object $booking ): void {
		$subject   = __( 'Your booking is confirmed', 'solo-booking' );
		$reply_to  = Option::get( 'reply_to_email' ) ?: get_option( 'admin_email' );
		$body      = View::render( 'emails.booking_confirmed', array( 'booking' => $booking ) );
		wp_mail( $booking->email, $subject, $body, $this->html_headers( $reply_to ) );
	}

	private function html_headers( string $reply_to = '' ): array {
		$headers = array( 'Content-Type: text/html; charset=UTF-8' );
		if ( $reply_to ) {
			$headers[] = "Reply-To: {$reply_to}";
		}
		return $headers;
	}
}
