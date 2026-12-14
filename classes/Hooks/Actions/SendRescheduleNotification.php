<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\BookingMailer;
use Techimium\SoloBooking\Hooks\BaseHook;
use function Techimium\SoloBooking\app;

/** Tell the customer when the owner moves their booking to a new time. */
class SendRescheduleNotification extends BaseHook {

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
