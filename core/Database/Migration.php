<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange -- schema migrations run DDL directly

abstract class Migration {

	protected string $table_name;

	/** Create or change the table. Migrations re-run after an update, so this must be idempotent. */
	abstract public function up(): void;

	/** Undo up(). */
	abstract public function down(): void;

	protected function add_table( string $sql ): void {
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		dbDelta( $sql );
	}

	protected function drop_table( string $table_name ): void {
		global $wpdb;

		$wpdb->query( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', $table_name ) );
	}

	protected function get_table_name(): string {
		global $wpdb;

		return $wpdb->prefix . $this->table_name;
	}
}
