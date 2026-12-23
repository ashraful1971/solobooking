<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Services\Booking\BookingMailer;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/**
 * Tell the customer a booking was cancelled, and the owner too when the customer did it.
 *
 * @since 1.0.0
 */
class SendCancellationNotification extends Hook {

	/**
	 * Get the WordPress hook to listen to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getName(): string {
		return HookName::BOOKING_CANCELLED;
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
	 * Email the client, and the owner when the client cancelled.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed ...$args Arguments the hook passes.
	 * @return void
	 */
	public function handle( ...$args ): void {
		$booking = $args[0] ?? null;

		if ( $booking ) {
			app( BookingMailer::class )->sendCancelled( $booking, (bool) ( $args[1] ?? false ) );
		}
	}
}
