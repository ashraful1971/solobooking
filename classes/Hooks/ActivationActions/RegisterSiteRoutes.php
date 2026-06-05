<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\ActivationActions;

use Techimium\SoloBooking\Core\Contracts\Action;
use Techimium\SoloBooking\Core\SiteRouter;

class RegisterSiteRoutes implements Action {

	public function handle() {
		SiteRouter::register_rewrite_rules();
		flush_rewrite_rules();
	}
}
