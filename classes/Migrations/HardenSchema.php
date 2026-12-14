<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Migrations;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange -- schema migrations run DDL directly

/**
 * Hardens the schema once the base tables exist: ensures InnoDB (so transactions
 * and foreign keys work), adds referential integrity, useful composite indexes,
 * and an `active` flag on booking types so a retired service can be archived
 * instead of deleted — never orphaning historical bookings.
 *
 * Every operation is guarded by an existence check so the migration is safe to
 * run repeatedly. Foreign keys are added/dropped with raw ALTERs because dbDelta
 * cannot express them.
 */
class HardenSchema extends BaseMigration {

	protected string $table_name = 'sb_bookings';

	public function up(): void {
		global $wpdb;

		$types    = $wpdb->prefix . 'sb_booking_types';
		$bookings = $wpdb->prefix . 'sb_bookings';
		$payments = $wpdb->prefix . 'sb_payments';
		$options  = $wpdb->prefix . 'sb_options';

		foreach ( array( $types, $bookings, $payments, $options ) as $table ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i ENGINE=InnoDB', $table ) );
		}

		if ( ! $this->column_exists( $types, 'active' ) ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i ADD COLUMN `active` tinyint(1) NOT NULL DEFAULT 1', $types ) );
		}

		$this->add_index( $bookings, 'idx_status_start_utc', array( 'status', 'start_utc' ) );
		$this->add_index( $bookings, 'idx_payment_id', array( 'payment_id' ) );
		$this->add_index( $bookings, 'idx_email', array( 'email' ) );

		$this->add_foreign_key( $bookings, 'fk_bookings_booking_type', 'booking_type_id', $types, 'RESTRICT' );
		$this->add_foreign_key( $bookings, 'fk_bookings_payment', 'payment_id', $payments, 'SET NULL' );
	}

	public function down(): void {
		global $wpdb;

		$types    = $wpdb->prefix . 'sb_booking_types';
		$bookings = $wpdb->prefix . 'sb_bookings';

		$this->drop_foreign_key( $bookings, 'fk_bookings_booking_type' );
		$this->drop_foreign_key( $bookings, 'fk_bookings_payment' );
		$this->drop_index( $bookings, 'idx_status_start_utc' );
		$this->drop_index( $bookings, 'idx_payment_id' );
		$this->drop_index( $bookings, 'idx_email' );

		if ( $this->column_exists( $types, 'active' ) ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i DROP COLUMN `active`', $types ) );
		}
	}

	private function column_exists( string $table, string $column ): bool {
		global $wpdb;

		return null !== $wpdb->get_var(
			$wpdb->prepare(
				'SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s AND COLUMN_NAME = %s',
				$wpdb->dbname,
				$table,
				$column
			)
		);
	}

	private function index_exists( string $table, string $index ): bool {
		global $wpdb;

		return null !== $wpdb->get_var(
			$wpdb->prepare(
				'SELECT INDEX_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s AND INDEX_NAME = %s',
				$wpdb->dbname,
				$table,
				$index
			)
		);
	}

	private function foreign_key_exists( string $table, string $name ): bool {
		global $wpdb;

		return null !== $wpdb->get_var(
			$wpdb->prepare(
				'SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s AND CONSTRAINT_NAME = %s AND CONSTRAINT_TYPE = %s',
				$wpdb->dbname,
				$table,
				$name,
				'FOREIGN KEY'
			)
		);
	}

	private function add_index( string $table, string $index, array $columns ): void {
		global $wpdb;

		if ( ! $this->index_exists( $table, $index ) ) {
			$placeholders = implode( ', ', array_fill( 0, count( $columns ), '%i' ) );

			// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared,WordPress.DB.PreparedSQL.NotPrepared,WordPress.DB.PreparedSQLPlaceholders.ReplacementsWrongNumber -- placeholders are only %i; the argument count follows the column list
			$wpdb->query( $wpdb->prepare( "ALTER TABLE %i ADD INDEX %i ($placeholders)", array_merge( array( $table, $index ), $columns ) ) );
		}
	}

	private function drop_index( string $table, string $index ): void {
		global $wpdb;

		if ( $this->index_exists( $table, $index ) ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i DROP INDEX %i', $table, $index ) );
		}
	}

	private function add_foreign_key( string $table, string $name, string $column, string $refTable, string $onDelete ): void {
		global $wpdb;

		if ( $this->foreign_key_exists( $table, $name ) ) {
			return;
		}

		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared,PluginCheck.Security.DirectDB.UnescapedDBParameter -- $onDelete is a fixed keyword supplied by up()
		$wpdb->query( $wpdb->prepare( "ALTER TABLE %i ADD CONSTRAINT %i FOREIGN KEY (%i) REFERENCES %i (`id`) ON DELETE $onDelete ON UPDATE CASCADE", $table, $name, $column, $refTable ) );
	}

	private function drop_foreign_key( string $table, string $name ): void {
		global $wpdb;

		if ( $this->foreign_key_exists( $table, $name ) ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i DROP FOREIGN KEY %i', $table, $name ) );
		}
	}
}
