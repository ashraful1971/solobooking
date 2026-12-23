<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\BookingMailer;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/**
 * A card payment arrived for a booking that could not be approved: the owner must refund it.
 *
 * @since 1.0.0
 */
class SendPaymentConflictNotification extends Hook {

	/**
	 * Get the WordPress hook to listen to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getName(): string {
		return HookName::PAYMENT_CONFLICT;
	}

	/**
	 * Get the hook type.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getType(): string {
		return self::ACTION;
	}

	/**
	 * Get how many arguments the hook passes on.
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	public function getArgsCount(): int {
		return 2;
	}

	/**
	 * Email the owner and the client.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed ...$args Arguments the hook passes.
	 * @return void
	 */
	public function handle( ...$args ): void {
		$booking = $args[0] ?? null;
		$payment = isset( $args[1] ) ? Payment::find( (int) $args[1] ) : null;

		if ( $booking && $payment ) {
			app( BookingMailer::class )->sendPaymentConflict( $booking, (int) $payment->amount );
		}
	}
}
