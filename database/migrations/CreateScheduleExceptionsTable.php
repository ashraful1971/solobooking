<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Migration;

/**
 * Single source of truth for date-specific deviations from the weekly schedule:
 * owner time-off / holidays (type=block), custom hours for a day (type=open),
 * and — later — imported Google Calendar busy events (source=google). Intervals
 * are stored in UTC, consistent with bookings.
 */
class CreateScheduleExceptionsTable extends Migration {

	protected string $table_name = 'sb_schedule_exceptions';

	public function up(): void {
		global $wpdb;

		$charset_collate = $wpdb->get_charset_collate();
		$table_name      = $this->get_table_name();

		$sql = "CREATE TABLE $table_name (
            `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
            `type` enum('block','open') NOT NULL DEFAULT 'block',
            `start_utc` datetime NOT NULL,
            `end_utc` datetime NOT NULL,
            `source` varchar(50) NOT NULL DEFAULT 'manual',
            `external_id` varchar(255) DEFAULT NULL,
            `title` varchar(255) DEFAULT NULL,
            `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (`id`),
            KEY `idx_range` (`start_utc`, `end_utc`),
            KEY `idx_source_external` (`source`, `external_id`)
        ) ENGINE=InnoDB $charset_collate;";

		$this->add_table( $sql );
	}

	public function down(): void {
		$this->drop_table( $this->get_table_name() );
	}
}
