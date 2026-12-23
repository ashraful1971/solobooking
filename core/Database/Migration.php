<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange -- schema migrations run DDL directly

/**
 * Creates or changes one table.
 *
 * @since 1.0.0
 */
abstract class Migration {

	/**
	 * Table without the WordPress prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected string $tableName;

	/**
	 * Create or change the table. Migrations re-run after an update, so this must be idempotent.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	abstract public function up(): void;

	/**
	 * Undo up().
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	abstract public function down(): void;

	/**
	 * Run a CREATE TABLE statement through dbDelta.
	 *
	 * @since 1.0.0
	 *
	 * @param string $sql SQL with placeholders.
	 * @return void
	 */
	protected function addTable( string $sql ): void {
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		dbDelta( $sql );
	}

	/**
	 * Drop a table.
	 *
	 * @since 1.0.0
	 *
	 * @param string $tableName Table name.
	 * @return void
	 */
	protected function dropTable( string $tableName ): void {
		global $wpdb;

		$wpdb->query( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', $tableName ) );
	}

	/**
	 * Get the table's name with the WordPress prefix.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	protected function getTableName(): string {
		global $wpdb;

		return $wpdb->prefix . $this->tableName;
	}
}
