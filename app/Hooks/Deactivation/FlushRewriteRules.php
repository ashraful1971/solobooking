<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Deactivation;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Action;

/**
 * Rebuilds the permalink rules.
 *
 * @since 1.0.0
 */
class FlushRewriteRules implements Action {

	/**
	 * Rebuild the rules.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function handle(): void {
		flush_rewrite_rules();
	}
}
