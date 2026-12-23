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
 *
 * @since 1.0.0
 */
class CreateScheduleExceptionsTable extends Migration {

	/**
	 * Table without the WordPress prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected string $tableName = 'sb_schedule_exceptions';

	/**
	 * Create or change the table.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function up(): void {
		global $wpdb;

		$charsetCollate = $wpdb->get_charset_collate();
		$tableName      = $this->getTableName();

		$sql = "CREATE TABLE $tableName (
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
        ) ENGINE=InnoDB $charsetCollate;";

		$this->addTable( $sql );
	}

	/**
	 * Drop the table.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function down(): void {
		$this->dropTable( $this->getTableName() );
	}
}
