<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\UninstallActions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Action;

/**
 * The stored schema version lives in WordPress's own options table — remove it
 * on uninstall so nothing is left behind.
 */
class CleanupOptions implements Action {

	public function handle() {
		delete_option( 'sb_db_version' );
	}
}
