<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\BookingMailer;
use Techimium\SoloBooking\Hooks\BaseHook;
use function Techimium\SoloBooking\app;

/**
 * Notify both parties when a booking is created — unless it is awaiting an
 * online (card) payment. In that case SendPaymentConfirmation takes over once
 * the payment succeeds, so a "confirmed" email is never sent before the client
 * has actually paid.
 */
class SendBookingNotification extends BaseHook {

	public function get_name() {
		return 'solo_booking/booking_created';
	}

	public function get_type() {
		return static::ACTION;
	}

	public function get_args_count() {
		return 2;
	}

	public function handle( ...$args ): void {
		$booking             = $args[0] ?? null;
		$awaitingCardPayment = $args[1] ?? false;

		if ( ! $booking || $awaitingCardPayment ) {
			return;
		}

		app( BookingMailer::class )->notify( $booking );
	}
}
