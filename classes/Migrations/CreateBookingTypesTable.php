<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Migrations;

defined( 'ABSPATH' ) || exit;

class CreateBookingTypesTable extends BaseMigration {

	protected string $table_name = 'sb_booking_types';

	public function up(): void {
		global $wpdb;

		$charset_collate = $wpdb->get_charset_collate();
		$table_name      = $this->get_table_name();

		$sql = "CREATE TABLE $table_name (
            `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
            `name` varchar(255) NOT NULL,
            `description` text,
            `price` decimal(10,2) NOT NULL DEFAULT 0.00,
            `duration` int UNSIGNED NOT NULL,
            `deposit_type` enum('fixed','percent') NOT NULL DEFAULT 'fixed',
            `deposit_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
            `buffer_time` int UNSIGNED NOT NULL DEFAULT 0,
            `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (`id`)
        ) $charset_collate;";

		$this->add_table( $sql );
	}

	public function down(): void {
		$this->drop_table( $this->get_table_name() );
	}
}
