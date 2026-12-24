<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Activation;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\App\Hooks\Actions\SendBookingReminders;
use Techimium\SoloBooking\Core\Contracts\Action;

/**
 * Plans the recurring events.
 *
 * @since 1.0.0
 */
class ScheduleCronJobs implements Action {

	/**
	 * Plan the events.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function handle(): void {
		ExpirePendingBookings::schedule();
		SendBookingReminders::schedule();
	}
}
