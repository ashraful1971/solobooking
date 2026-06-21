<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Migration;

abstract class BaseMigration implements Migration {

	protected string $table_name;

	public static function instance(): self {
		return new static();
	}

	protected function add_table( string $sql ): void {
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		dbDelta( $sql );
	}

	protected function drop_table( string $table_name ): void {
		global $wpdb;

		// phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared,WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- table name from class constants
		$wpdb->query( "DROP TABLE IF EXISTS `$table_name`" );
	}

	protected function get_table_name(): string {
		global $wpdb;

		return $wpdb->prefix . $this->table_name;
	}
}
