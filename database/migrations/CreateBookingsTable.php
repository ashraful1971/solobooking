<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Migration;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange -- schema migrations run DDL directly

class CreateBookingsTable extends Migration {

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
            `amount` bigint NOT NULL DEFAULT 0,
            `paid_amount` bigint NOT NULL DEFAULT 0,
            `start_local` datetime NOT NULL,
            `end_local` datetime NOT NULL,
            `start_utc` datetime NOT NULL,
            `end_utc` datetime NOT NULL,
            `business_tz` varchar(50) NOT NULL DEFAULT 'UTC',
            `customer_tz` varchar(50) DEFAULT NULL,
            `status` enum('pending','approved','rejected','cancelled','expired') NOT NULL DEFAULT 'pending',
            `manage_seed` char(64) DEFAULT NULL,
            `reminder_sent_at` datetime DEFAULT NULL,
            `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (`id`),
            KEY `idx_booking_type_id` (`booking_type_id`),
            KEY `idx_start_local` (`start_local`),
            KEY `idx_status` (`status`),
            KEY `idx_created_at` (`created_at`),
            KEY `idx_start_utc` (`start_utc`),
            KEY `idx_status_start_utc` (`status`, `start_utc`),
            KEY `idx_payment_id` (`payment_id`),
            KEY `idx_email` (`email`)
        ) ENGINE=InnoDB $charset_collate;";

		$this->add_table( $sql );

		// dbDelta cannot express foreign keys.
		$this->add_foreign_key( 'fk_bookings_booking_type', 'booking_type_id', $wpdb->prefix . 'sb_booking_types', 'RESTRICT' );
		$this->add_foreign_key( 'fk_bookings_payment', 'payment_id', $wpdb->prefix . 'sb_payments', 'SET NULL' );
	}

	public function down(): void {
		$this->drop_table( $this->get_table_name() );
	}

	private function add_foreign_key( string $name, string $column, string $ref_table, string $on_delete ): void {
		global $wpdb;

		$table  = $this->get_table_name();
		$exists = $wpdb->get_var(
			$wpdb->prepare(
				'SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s AND CONSTRAINT_NAME = %s AND CONSTRAINT_TYPE = %s',
				$wpdb->dbname,
				$table,
				$name,
				'FOREIGN KEY'
			)
		);

		if ( null !== $exists ) {
			return;
		}

		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared,PluginCheck.Security.DirectDB.UnescapedDBParameter -- $on_delete is a fixed keyword supplied by up()
		$wpdb->query( $wpdb->prepare( "ALTER TABLE %i ADD CONSTRAINT %i FOREIGN KEY (%i) REFERENCES %i (`id`) ON DELETE $on_delete ON UPDATE CASCADE", $table, $name, $column, $ref_table ) );
	}
}
