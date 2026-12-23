<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Booking\ReminderService;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/**
 * Cron sweep that emails each customer one reminder before their booking.
 *
 * @since 1.0.0
 */
class SendBookingReminders extends Hook {

	/**
	 * WP-Cron event that runs this.
	 *
	 * @since 1.0.0
	 */
	public const CRON_HOOK = 'solo_booking_send_reminders';

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 */
	public function __construct() {
		// Plugin updates do not re-activate, so the event is ensured on every request.
		add_action( 'init', [ self::class, 'schedule' ] );
	}

	/**
	 * Get the WordPress hook to listen to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getName(): string {
		return self::CRON_HOOK;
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
	 * Send the reminders that are due.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed ...$args Arguments the hook passes.
	 * @return void
	 */
	public function handle( ...$args ): void {
		app( ReminderService::class )->sendDue();
	}

	/**
	 * Plan the event.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public static function schedule(): void {
		if ( ! wp_next_scheduled( self::CRON_HOOK ) ) {
			wp_schedule_event( time(), ExpirePendingBookings::RECURRENCE, self::CRON_HOOK );
		}
	}

	/**
	 * Remove the event.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public static function unschedule(): void {
		wp_clear_scheduled_hook( self::CRON_HOOK );
	}
}
