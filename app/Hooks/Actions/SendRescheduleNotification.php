<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Booking\BookingMailer;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/** Tell the customer when the owner moves their booking to a new time. */
class SendRescheduleNotification extends Hook {

	public function get_name() {
		return 'solo_booking/booking_rescheduled';
	}

	public function get_type() {
		return static::ACTION;
	}

	public function get_args_count() {
		return 2;
	}

	public function handle( ...$args ): void {
		$booking = $args[0] ?? null;

		if ( $booking ) {
			app( BookingMailer::class )->sendRescheduled( $booking );
		}
	}
}
