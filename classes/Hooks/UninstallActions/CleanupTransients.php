<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\UninstallActions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Action;

/**
 * On uninstall the migrations drop our tables, but the slot/rate-limit
 * transients we set live in WordPress's own options table — clear them too so
 * nothing is left behind.
 */
class CleanupTransients implements Action {

	public function handle() {
		global $wpdb;

		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- options table name with literal patterns
		$wpdb->query(
			"DELETE FROM {$wpdb->options} WHERE option_name LIKE '_transient_sb_%' OR option_name LIKE '_transient_timeout_sb_%'"
		);
	}
}
