<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Deactivation;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\App\Hooks\Actions\SendBookingReminders;
use Techimium\SoloBooking\Core\Contracts\Action;

/**
 * Removes the recurring events.
 *
 * @since 1.0.0
 */
class UnscheduleCronJobs implements Action {

	/**
	 * Remove the events.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function handle(): void {
		ExpirePendingBookings::unschedule();
		SendBookingReminders::unschedule();
	}
}
