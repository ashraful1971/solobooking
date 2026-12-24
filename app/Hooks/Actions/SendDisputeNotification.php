<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Services\Booking\BookingMailer;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/**
 * A client disputed a card payment: the owner must answer in Stripe.
 *
 * @since 1.0.0
 */
class SendDisputeNotification extends Hook {

	/**
	 * Get the WordPress hook to listen to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getName(): string {
		return HookName::PAYMENT_DISPUTED;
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
	 * Email the owner.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed ...$args Arguments the hook passes.
	 * @return void
	 */
	public function handle( ...$args ): void {
		$booking = $args[0] ?? null;

		if ( $booking ) {
			app( BookingMailer::class )->sendDisputeOpened( $booking, (int) ( $args[1] ?? 0 ) );
		}
	}
}
