<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\ReminderService;
use Techimium\SoloBooking\Hooks\BaseHook;
use function Techimium\SoloBooking\app;

/** Cron sweep that emails each customer one reminder before their booking. */
class SendBookingReminders extends BaseHook {

	public const CRON_HOOK = 'solo_booking_send_reminders';

	public function __construct() {
		// Existing sites upgrade without re-activating, so the event is ensured on every request.
		add_action( 'init', array( self::class, 'schedule' ) );
	}

	public function get_name() {
		return self::CRON_HOOK;
	}

	public function get_type() {
		return static::ACTION;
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
