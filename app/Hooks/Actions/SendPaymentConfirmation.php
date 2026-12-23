<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Booking\BookingMailer;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/**
 * Send the booking emails once an online payment has completed — the point at
 * which a card booking actually becomes confirmed.
 *
 * @since 1.0.0
 */
class SendPaymentConfirmation extends Hook {

	/**
	 * Get the WordPress hook to listen to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getName(): string {
		return HookName::PAYMENT_COMPLETED;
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
	 * Email the owner and the client.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed ...$args Arguments the hook passes.
	 * @return void
	 */
	public function handle( ...$args ): void {
		$booking = $args[0] ?? null;
		if ( ! $booking ) {
			return;
		}

		// Re-fetch so the email reflects the now-approved status.
		$fresh = Booking::query()->find( (int) $booking->id );
		if ( $fresh ) {
			app( BookingMailer::class )->notify( $fresh );
		}
	}
}
