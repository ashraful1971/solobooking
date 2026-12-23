<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Deactivation;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\App\Hooks\Actions\SendBookingReminders;
use Techimium\SoloBooking\Core\Contracts\Action;

class UnscheduleCronJobs implements Action {

	public function handle() {
		ExpirePendingBookings::unschedule();
		SendBookingReminders::unschedule();
	}
}
