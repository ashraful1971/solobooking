<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Booking\UnpaidCardHolds;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/**
 * Frees the time of card checkouts that were not finished.
 *
 * @since 1.0.0
 */
class ExpirePendingBookings extends Hook {

	/**
	 * WP-Cron event that runs this.
	 *
	 * @since 1.0.0
	 */
	private const CRON_HOOK = 'solo_booking_expire_pending';

	/**
	 * Name of the five-minute schedule.
	 *
	 * @since 1.0.0
	 */
	public const RECURRENCE = 'sb_five_minutes';

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 */
	public function __construct() {
		// Must be registered on every request, not just at activation: WP-Cron
		// can only reschedule a recurring event whose schedule it still knows.
		// phpcs:ignore WordPress.WP.CronInterval.CronSchedulesInterval -- 30-minute card holds need a sweep far more often than hourly
		add_filter( 'cron_schedules', [ self::class, 'addCronSchedule' ] );
	}

	/**
	 * Add the five-minute schedule.
	 *
	 * @since 1.0.0
	 *
	 * @param array $schedules Schedules WP-Cron knows.
	 * @return array
	 */
	public static function addCronSchedule( array $schedules ): array {
		$schedules[ self::RECURRENCE ] = [
			'interval' => 5 * MINUTE_IN_SECONDS,
			'display'  => __( 'Every five minutes', 'solo-booking' ),
		];

		return $schedules;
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
	 * End the checkouts that ran out of time.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed ...$args Arguments the hook passes.
	 * @return void
	 */
	public function handle( ...$args ): void {
		app( UnpaidCardHolds::class )->sweep();
	}

	/**
	 * Plan the event, replacing one with an outdated interval.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public static function schedule(): void {
		$event = wp_get_scheduled_event( self::CRON_HOOK );

		if ( $event && $event->schedule === self::RECURRENCE ) {
			return;
		}

		self::unschedule();
		wp_schedule_event( time(), self::RECURRENCE, self::CRON_HOOK );
	}

	/**
	 * Remove the event.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public static function unschedule(): void {
		$timestamp = wp_next_scheduled( self::CRON_HOOK );
		if ( $timestamp ) {
			wp_unschedule_event( $timestamp, self::CRON_HOOK );
		}
	}
}
