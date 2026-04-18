<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\DeactivationAction;

use Techimium\SoloBooking\Core\Contracts\Action;

class FlushRewriteRules implements Action {

	public function handle() {
		flush_rewrite_rules();
	}
}
