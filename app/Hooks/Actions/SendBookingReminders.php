<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Booking\ReminderService;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/** Cron sweep that emails each customer one reminder before their booking. */
class SendBookingReminders extends Hook {

	public const CRON_HOOK = 'solo_booking_send_reminders';

	public function __construct() {
		// Plugin updates do not re-activate, so the event is ensured on every request.
		add_action( 'init', [ self::class, 'schedule' ] );
	}

	public function getName(): string {
		return self::CRON_HOOK;
	}

	public function getType(): string {
		return self::ACTION;
	}

	public function handle( ...$args ) {
		app( ReminderService::class )->sendDue();
	}

	public static function schedule(): void {
		if ( ! wp_next_scheduled( self::CRON_HOOK ) ) {
			wp_schedule_event( time(), ExpirePendingBookings::RECURRENCE, self::CRON_HOOK );
		}
	}

	public static function unschedule(): void {
		wp_clear_scheduled_hook( self::CRON_HOOK );
	}
}
