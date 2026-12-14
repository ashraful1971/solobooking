<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\UninstallActions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Action;

/**
 * The stored schema version and the randomized log-filename suffix (see
 * Core\Log) and the slot-cache version live in WordPress's own options table — remove them on uninstall
 * so nothing is left behind.
 */
class CleanupOptions implements Action {

	public function handle() {
		delete_option( 'sb_db_version' );
		delete_option( 'solo_booking_log_suffix' );
		delete_option( 'sb_slots_version' );
	}
}
