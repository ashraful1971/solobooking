<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Migrations;

defined( 'ABSPATH' ) || exit;

class CreateBookingsTable extends BaseMigration {

	protected string $table_name = 'sb_bookings';

	public function up(): void {
		global $wpdb;

		$charset_collate = $wpdb->get_charset_collate();
		$table_name      = $this->get_table_name();

		// Status enum kept in sync with Enums\BookingStatus.
		// payment_id is nullable — cash bookings have no payment record.
		$sql = "CREATE TABLE $table_name (
            `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
            `booking_type_id` bigint UNSIGNED NOT NULL,
            `payment_id` bigint UNSIGNED DEFAULT NULL,
            `name` varchar(150) NOT NULL,
            `phone` varchar(30) NOT NULL,
            `email` varchar(254) NOT NULL,
            `description` text,
            `amount` decimal(10,2) NOT NULL DEFAULT 0.00,
            `paid_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
            `start_local` datetime NOT NULL,
            `end_local` datetime NOT NULL,
            `start_utc` datetime NOT NULL,
            `end_utc` datetime NOT NULL,
            `business_tz` varchar(50) NOT NULL DEFAULT 'UTC',
            `customer_tz` varchar(50) DEFAULT NULL,
            `status` enum('pending','approved','rejected','cancelled','expired') NOT NULL DEFAULT 'pending',
            `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (`id`),
            KEY `idx_booking_type_id` (`booking_type_id`),
            KEY `idx_start_local` (`start_local`),
            KEY `idx_status` (`status`),
            KEY `idx_created_at` (`created_at`),
            KEY `idx_start_utc` (`start_utc`)
        ) $charset_collate;";

		$this->add_table( $sql );
	}

	public function down(): void {
		$this->drop_table( $this->get_table_name() );
	}
}
