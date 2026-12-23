<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Activation;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\App\Hooks\Actions\SendBookingReminders;
use Techimium\SoloBooking\Core\Contracts\Action;

class ScheduleCronJobs implements Action {

	public function handle() {
		ExpirePendingBookings::schedule();
		SendBookingReminders::schedule();
	}
}
