<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Migration;

class CreateBookingTypesTable extends Migration {

	protected string $table_name = 'sb_booking_types';

	public function up(): void {
		global $wpdb;

		$charset_collate = $wpdb->get_charset_collate();
		$table_name      = $this->get_table_name();

		$sql = "CREATE TABLE $table_name (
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
        ) ENGINE=InnoDB $charset_collate;";

		$this->add_table( $sql );
	}

	public function down(): void {
		$this->drop_table( $this->get_table_name() );
	}
}
