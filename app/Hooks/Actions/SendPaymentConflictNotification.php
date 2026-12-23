<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\BookingMailer;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/** A card payment arrived for a booking that could not be approved: the owner must refund it. */
class SendPaymentConflictNotification extends Hook {

	public function getName(): string {
		return HookName::PAYMENT_CONFLICT;
	}

	public function getType(): string {
		return self::ACTION;
	}

	public function getArgsCount(): int {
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
