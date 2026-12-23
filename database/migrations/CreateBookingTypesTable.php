<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Migration;

/**
 * The table of services.
 *
 * @since 1.0.0
 */
class CreateBookingTypesTable extends Migration {

	/**
	 * Table without the WordPress prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected string $tableName = 'sb_booking_types';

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
            `name` varchar(255) NOT NULL,
            `description` text,
            `price` bigint NOT NULL DEFAULT 0,
            `duration` int UNSIGNED NOT NULL,
            `deposit_type` enum('fixed','percent') NOT NULL DEFAULT 'fixed',
            `deposit_amount` bigint NOT NULL DEFAULT 0,
            `buffer_time` int UNSIGNED NOT NULL DEFAULT 0,
            `active` tinyint(1) NOT NULL DEFAULT 1,
            `tile_color` varchar(16) DEFAULT NULL,
            `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (`id`)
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
