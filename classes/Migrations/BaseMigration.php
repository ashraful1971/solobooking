<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Migrations;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange -- schema migrations run DDL directly

use Techimium\SoloBooking\Core\Contracts\Migration;

abstract class BaseMigration implements Migration {

	protected string $table_name;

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
