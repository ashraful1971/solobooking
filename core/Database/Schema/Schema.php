<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database\Schema;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.PreparedSQL,WordPress.DB.PreparedSQLPlaceholders,PluginCheck.Security.DirectDB.UnescapedDBParameter,WordPress.DB.DirectDatabaseQuery -- builds the plugin's own table definitions; names go through %i

use RuntimeException;
use Techimium\SoloBooking\Core\Support\Log;

/**
 * Creates and changes tables from a Blueprint.
 *
 * MySQL cannot roll back a table change, so a migration that stopped halfway runs again from its start.
 * Every step here therefore skips what is already done.
 *
 * @since 1.0.0
 */
final class Schema {

	/**
	 * Create a table unless it exists.
	 *
	 * @since 1.0.0
	 *
	 * @param string   $table  Table without the WordPress prefix.
	 * @param callable $define Receives the Blueprint to fill in.
	 * @return void
	 * @throws RuntimeException When the database refuses.
	 */
	public static function create( string $table, callable $define ): void {
		global $wpdb;

		$blueprint = new Blueprint();
		$define( $blueprint );

		if ( ! self::hasTable( $table ) ) {
			$lines = [];
			foreach ( $blueprint->columns() as $column ) {
				$lines[] = $wpdb->prepare( '%i ', $column->name() ) . $column->toSql();
			}
			$lines[] = 'PRIMARY KEY (`id`)';

			self::run( $wpdb->prepare( 'CREATE TABLE %i (', self::name( $table ) ) . implode( ', ', array_merge( $lines, array_values( $blueprint->indexes() ) ) ) . ') ENGINE=InnoDB ' . $wpdb->get_charset_collate() );
		}

		self::addForeignKeys( $table, $blueprint );
	}

	/**
	 * Change a table: drops and renames first, then columns, indexes and foreign keys.
	 *
	 * @since 1.0.0
	 *
	 * @param string   $table  Table without the WordPress prefix.
	 * @param callable $define Receives the Blueprint to fill in.
	 * @return void
	 * @throws RuntimeException When the database refuses.
	 */
	public static function table( string $table, callable $define ): void {
		global $wpdb;

		$blueprint = new Blueprint();
		$define( $blueprint );
		$alter = $wpdb->prepare( 'ALTER TABLE %i ', self::name( $table ) );

		foreach ( $blueprint->droppedForeignKeys() as $column ) {
			if ( self::hasForeignKey( $table, $column ) ) {
				self::run( $alter . $wpdb->prepare( 'DROP FOREIGN KEY %i', self::foreignKeyName( $table, $column ) ) );
			}
		}

		foreach ( $blueprint->droppedIndexes() as $index ) {
			if ( self::hasIndex( $table, $index ) ) {
				self::run( $alter . $wpdb->prepare( 'DROP INDEX %i', $index ) );
			}
		}

		foreach ( $blueprint->renames() as $from => $to ) {
			if ( self::hasColumn( $table, $from ) && ! self::hasColumn( $table, $to ) ) {
				self::run( $alter . $wpdb->prepare( 'CHANGE COLUMN %i %i ', $from, $to ) . self::definitionOf( $table, $from ) );
			}
		}

		foreach ( $blueprint->droppedColumns() as $column ) {
			if ( self::hasColumn( $table, $column ) ) {
				self::run( $alter . $wpdb->prepare( 'DROP COLUMN %i', $column ) );
			}
		}

		foreach ( $blueprint->columns() as $column ) {
			if ( $column->isChange() ) {
				self::run( $alter . $wpdb->prepare( 'MODIFY COLUMN %i ', $column->name() ) . $column->toSql() );
			} elseif ( ! self::hasColumn( $table, $column->name() ) ) {
				self::run( $alter . $wpdb->prepare( 'ADD COLUMN %i ', $column->name() ) . $column->toSql() );
			}
		}

		foreach ( $blueprint->indexes() as $name => $definition ) {
			if ( ! self::hasIndex( $table, $name ) ) {
				self::run( $alter . 'ADD ' . $definition );
			}
		}

		self::addForeignKeys( $table, $blueprint );
	}

	/**
	 * Drop a table.
	 *
	 * @since 1.0.0
	 *
	 * @param string $table Table without the WordPress prefix.
	 * @return void
	 * @throws RuntimeException When the database refuses.
	 */
	public static function dropIfExists( string $table ): void {
		global $wpdb;

		self::run( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', self::name( $table ) ) );
	}

	/**
	 * Whether a table exists.
	 *
	 * @since 1.0.0
	 *
	 * @param string $table Table without the WordPress prefix.
	 * @return bool
	 */
	public static function hasTable( string $table ): bool {
		global $wpdb;

		return $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( self::name( $table ) ) ) ) !== null;
	}

	/**
	 * Whether a table has a column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $table  Table without the WordPress prefix.
	 * @param string $column Column name.
	 * @return bool
	 */
	public static function hasColumn( string $table, string $column ): bool {
		global $wpdb;

		return $wpdb->get_var( $wpdb->prepare( 'SHOW COLUMNS FROM %i LIKE %s', self::name( $table ), $wpdb->esc_like( $column ) ) ) !== null;
	}

	/**
	 * Whether a table has an index.
	 *
	 * @since 1.0.0
	 *
	 * @param string $table Table without the WordPress prefix.
	 * @param string $index Index name.
	 * @return bool
	 */
	private static function hasIndex( string $table, string $index ): bool {
		global $wpdb;

		return $wpdb->get_var( $wpdb->prepare( 'SHOW INDEX FROM %i WHERE Key_name = %s', self::name( $table ), $index ) ) !== null;
	}

	/**
	 * Whether a column has the foreign key that Schema gives it.
	 *
	 * @since 1.0.0
	 *
	 * @param string $table  Table without the WordPress prefix.
	 * @param string $column Column name.
	 * @return bool
	 */
	private static function hasForeignKey( string $table, string $column ): bool {
		global $wpdb;

		return $wpdb->get_var(
			$wpdb->prepare(
				'SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = %s AND CONSTRAINT_NAME = %s',
				self::name( $table ),
				self::foreignKeyName( $table, $column )
			)
		) !== null;
	}

	/**
	 * Add the foreign keys that are missing. Some hosts do not allow them; the plugin works without, so a
	 * refusal is logged and does not stop the installation.
	 *
	 * @since 1.0.0
	 *
	 * @param string    $table     Table without the WordPress prefix.
	 * @param Blueprint $blueprint Describes the table.
	 * @return void
	 */
	private static function addForeignKeys( string $table, Blueprint $blueprint ): void {
		global $wpdb;

		foreach ( $blueprint->foreignKeys() as $column => $target ) {
			if ( self::hasForeignKey( $table, $column ) ) {
				continue;
			}

			$suppressed = $wpdb->suppress_errors();
			$added      = $wpdb->query(
				$wpdb->prepare(
					'ALTER TABLE %i ADD CONSTRAINT %i FOREIGN KEY (%i) REFERENCES %i (`id`) ON DELETE RESTRICT',
					self::name( $table ),
					self::foreignKeyName( $table, $column ),
					$column,
					self::name( $target )
				)
			);
			$error      = $wpdb->last_error;
			$wpdb->suppress_errors( $suppressed );

			if ( $added === false ) {
				Log::error( sprintf( 'The foreign key on %s.%s could not be added: %s', self::name( $table ), $column, $error ) );
			}
		}
	}

	/**
	 * Name a foreign key. The name must be unique in the whole database, which several sites may share, so
	 * it holds the table's prefix.
	 *
	 * @since 1.0.0
	 *
	 * @param string $table  Table without the WordPress prefix.
	 * @param string $column Column name.
	 * @return string
	 */
	private static function foreignKeyName( string $table, string $column ): string {
		return self::name( $table ) . '_' . $column . '_fk';
	}

	/**
	 * Read a column's definition. MySQL 5.7 needs it repeated to rename the column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $table  Table without the WordPress prefix.
	 * @param string $column Column name.
	 * @return string
	 */
	private static function definitionOf( string $table, string $column ): string {
		global $wpdb;

		$sql = (string) $wpdb->get_var( $wpdb->prepare( 'SHOW CREATE TABLE %i', self::name( $table ) ), 1 );
		preg_match( '/^\s*`' . preg_quote( $column, '/' ) . '` (.+?),?$/m', $sql, $match );

		return $match[1] ?? '';
	}

	/**
	 * Get a table's name with the WordPress prefix.
	 *
	 * @since 1.0.0
	 *
	 * @param string $table Table without the WordPress prefix.
	 * @return string
	 */
	private static function name( string $table ): string {
		global $wpdb;

		return $wpdb->prefix . $table;
	}

	/**
	 * Run a statement.
	 *
	 * @since 1.0.0
	 *
	 * @param string $sql Escaped SQL.
	 * @return void
	 * @throws RuntimeException When the database refuses.
	 */
	private static function run( string $sql ): void {
		global $wpdb;

		if ( $wpdb->query( $sql ) === false ) {
			throw new RuntimeException( esc_html( $wpdb->last_error . ' — ' . $wpdb->remove_placeholder_escape( $sql ) ) );
		}
	}
}
