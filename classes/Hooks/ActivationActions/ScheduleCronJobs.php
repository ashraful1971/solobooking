<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\ActivationActions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Action;
use Techimium\SoloBooking\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\Hooks\Actions\SendBookingReminders;

class ScheduleCronJobs implements Action {

	public function handle() {
		ExpirePendingBookings::schedule();
		SendBookingReminders::schedule();
	}
}
