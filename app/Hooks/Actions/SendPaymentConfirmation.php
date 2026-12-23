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
 */
class SendPaymentConfirmation extends Hook {

	public function getName(): string {
		return HookName::PAYMENT_COMPLETED;
	}

	public function getType(): string {
		return self::ACTION;
	}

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
