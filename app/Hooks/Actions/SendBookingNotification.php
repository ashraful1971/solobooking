<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingSource;
use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Services\Booking\BookingMailer;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/**
 * Notify both parties when a booking is created — unless it is awaiting an
 * online (card) payment. In that case SendPaymentConfirmation takes over once
 * the payment succeeds, so a "confirmed" email is never sent before the client
 * has actually paid.
 *
 * @since 1.0.0
 */
class SendBookingNotification extends Hook {

	/**
	 * Get the WordPress hook to listen to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getName(): string {
		return HookName::BOOKING_CREATED;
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
		return 3;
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
		$booking             = $args[0] ?? null;
		$awaitingCardPayment = $args[1] ?? false;
		$context             = $args[2] ?? [];

		if ( ! $booking || $awaitingCardPayment ) {
			return;
		}

		// The owner made an admin booking themselves: no alert for it, and the
		// customer is only emailed when the owner asked for that.
		if ( ( $context['source'] ?? '' ) === BookingSource::ADMIN ) {
			if ( ! empty( $context['notify_customer'] ) ) {
				app( BookingMailer::class )->notifyCustomerOnly( $booking );
			}

			return;
		}

		app( BookingMailer::class )->notify( $booking );
	}
}
