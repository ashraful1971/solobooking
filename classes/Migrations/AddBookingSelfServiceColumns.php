<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Migrations;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange -- schema migrations run DDL directly

use Techimium\SoloBooking\App\Models\Option;

/**
 * Per-booking manage-link secret and reminder flag, plus defaults for the
 * self-service settings. Guarded so it is safe to re-run on every upgrade.
 */
class AddBookingSelfServiceColumns extends BaseMigration {

	protected string $table_name = 'sb_bookings';

	private const OPTION_DEFAULTS = array(
		'reminder_hours'        => '24',
		'allow_customer_cancel' => '1',
		'cancel_cutoff_hours'   => '24',
	);

	public function up(): void {
		global $wpdb;

		$table = $this->get_table_name();

		foreach ( array(
			'manage_seed'      => 'char(64) DEFAULT NULL',
			'reminder_sent_at' => 'datetime DEFAULT NULL',
		) as $column => $definition ) {
			if ( ! $this->column_exists( $table, $column ) ) {
				// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared,PluginCheck.Security.DirectDB.UnescapedDBParameter -- $definition is a constant column definition
				$wpdb->query( $wpdb->prepare( "ALTER TABLE %i ADD COLUMN %i $definition", $table, $column ) );
			}
		}

		foreach ( self::OPTION_DEFAULTS as $name => $value ) {
			if ( null === Option::get( $name ) ) {
				Option::set( $name, $value );
			}
		}
	}

	public function down(): void {
		global $wpdb;

		$table = $this->get_table_name();

		foreach ( array( 'manage_seed', 'reminder_sent_at' ) as $column ) {
			if ( $this->column_exists( $table, $column ) ) {
				$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i DROP COLUMN %i', $table, $column ) );
			}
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
}
