<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Migration;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange -- schema migrations run DDL directly

/**
 * The table of bookings.
 *
 * @since 1.0.0
 */
class CreateBookingsTable extends Migration {

	/**
	 * Table without the WordPress prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected string $tableName = 'sb_bookings';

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

		// Status enum kept in sync with Constants\BookingStatus.
		// payment_id is nullable — cash bookings have no payment record.
		$sql = "CREATE TABLE $tableName (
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
        ) ENGINE=InnoDB $charsetCollate;";

		$this->addTable( $sql );

		// dbDelta cannot express foreign keys.
		$this->addForeignKey( 'fk_bookings_booking_type', 'booking_type_id', $wpdb->prefix . 'sb_booking_types', 'RESTRICT' );
		$this->addForeignKey( 'fk_bookings_payment', 'payment_id', $wpdb->prefix . 'sb_payments', 'SET NULL' );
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

	/**
	 * Add a foreign key unless it exists; dbDelta cannot.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name     Name of the constraint.
	 * @param string $column   Column name.
	 * @param string $refTable Table that is referred to, with prefix.
	 * @param string $onDelete What happens to the row when the other one is deleted.
	 * @return void
	 */
	private function addForeignKey( string $name, string $column, string $refTable, string $onDelete ): void {
		global $wpdb;

		$table  = $this->getTableName();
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
		$wpdb->query( $wpdb->prepare( "ALTER TABLE %i ADD CONSTRAINT %i FOREIGN KEY (%i) REFERENCES %i (`id`) ON DELETE $onDelete ON UPDATE CASCADE", $table, $name, $column, $refTable ) );
	}
}
