<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Migrations;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange -- schema migrations run DDL directly

use Techimium\SoloBooking\Support\TileColor;

/** Stable tile colour per service. Guarded so it is safe to re-run on every upgrade. */
class AddServiceTileColor extends BaseMigration {

	protected string $table_name = 'sb_booking_types';

	public function up(): void {
		global $wpdb;

		$table = $this->get_table_name();

		if ( ! $this->column_exists( $table, 'tile_color' ) ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i ADD COLUMN tile_color varchar(16) DEFAULT NULL', $table ) );
		}

		$rows = $wpdb->get_results( $wpdb->prepare( 'SELECT id, name, tile_color FROM %i ORDER BY id ASC', $table ), ARRAY_A );
		foreach ( $rows as $index => $row ) {
			if ( null !== $row['tile_color'] ) {
				continue;
			}
			$others = $rows;
			unset( $others[ $index ] );
			$color                        = TileColor::pick( (int) $row['id'], (string) $row['name'], array_values( $others ) );
			$rows[ $index ]['tile_color'] = $color;
			$wpdb->query( $wpdb->prepare( 'UPDATE %i SET tile_color = %s, updated_at = updated_at WHERE id = %d', $table, $color, (int) $row['id'] ) );
		}
	}

	public function down(): void {
		global $wpdb;

		$table = $this->get_table_name();

		if ( $this->column_exists( $table, 'tile_color' ) ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i DROP COLUMN tile_color', $table ) );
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
