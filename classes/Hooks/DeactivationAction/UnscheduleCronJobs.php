<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\DeactivationAction;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Action;
use Techimium\SoloBooking\Hooks\Actions\ExpirePendingBookings;

class UnscheduleCronJobs implements Action {

	public function handle() {
		ExpirePendingBookings::unschedule();
	}
}
