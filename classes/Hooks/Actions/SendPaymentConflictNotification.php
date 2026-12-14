<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\BookingMailer;
use Techimium\SoloBooking\Hooks\BaseHook;
use function Techimium\SoloBooking\app;

/** A card payment arrived for a booking that could not be approved: the owner must refund it. */
class SendPaymentConflictNotification extends BaseHook {

	public function get_name() {
		return 'solo_booking/payment_conflict';
	}

	public function get_type() {
		return static::ACTION;
	}

	public function get_args_count() {
		return 2;
	}

	public function handle( ...$args ): void {
		$booking = $args[0] ?? null;
		$payment = isset( $args[1] ) ? Payment::find( (int) $args[1] ) : null;

		if ( $booking && $payment ) {
			app( BookingMailer::class )->sendPaymentConflict( $booking, (int) $payment->amount );
		}
	}
}
