<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database\Schema;

defined( 'ABSPATH' ) || exit;

/**
 * Describes a table, or changes to one. Schema turns it into SQL.
 *
 * @since 1.0.0
 */
final class Blueprint {

	/**
	 * Columns to add or change.
	 *
	 * @since 1.0.0
	 * @var ColumnDefinition[]
	 */
	private array $columns = [];

	/**
	 * Index name => its columns, the length indexed of each (null for all of it) and whether it is unique.
	 *
	 * @since 1.0.0
	 * @var array<string,array{columns: string[], length: int|null, unique: bool}>
	 */
	private array $indexes = [];

	/**
	 * Column => table it refers to, without prefix.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	private array $foreignKeys = [];

	/**
	 * Old column name => new name.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	private array $renames = [];

	/**
	 * Columns to drop.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	private array $droppedColumns = [];

	/**
	 * Names of indexes to drop.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	private array $droppedIndexes = [];

	/**
	 * Columns whose foreign key is dropped.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	private array $droppedForeignKeys = [];

	/**
	 * Add the numbered primary key `id`.
	 *
	 * @since 1.0.0
	 *
	 * @return ColumnDefinition
	 */
	public function id(): ColumnDefinition {
		return $this->foreignId( 'id' )->autoIncrement();
	}

	/**
	 * Add a column for the id of a row in another table; follow with constrained().
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Column name.
	 * @return ColumnDefinition
	 */
	public function foreignId( string $name ): ColumnDefinition {
		return $this->column( $name, 'bigint(20) unsigned' );
	}

	/**
	 * Add a text column with a maximum length.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name   Column name.
	 * @param int    $length Most characters it can hold.
	 * @return ColumnDefinition
	 */
	public function string( string $name, int $length = 255 ): ColumnDefinition {
		return $this->column( $name, "varchar($length)" );
	}

	/**
	 * Add a text column with a fixed length.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name   Column name.
	 * @param int    $length Number of characters.
	 * @return ColumnDefinition
	 */
	public function char( string $name, int $length ): ColumnDefinition {
		return $this->column( $name, "char($length)" );
	}

	/**
	 * Add a column for text up to 64 KB.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Column name.
	 * @return ColumnDefinition
	 */
	public function text( string $name ): ColumnDefinition {
		return $this->column( $name, 'text' );
	}

	/**
	 * Add a column for long text, such as JSON.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Column name.
	 * @return ColumnDefinition
	 */
	public function longText( string $name ): ColumnDefinition {
		return $this->column( $name, 'longtext' );
	}

	/**
	 * Add a column for whole numbers of 0 or more.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Column name.
	 * @return ColumnDefinition
	 */
	public function unsignedInteger( string $name ): ColumnDefinition {
		return $this->column( $name, 'int(10) unsigned' );
	}

	/**
	 * Add a column for large whole numbers, such as amounts in minor units.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Column name.
	 * @return ColumnDefinition
	 */
	public function bigInteger( string $name ): ColumnDefinition {
		return $this->column( $name, 'bigint(20)' );
	}

	/**
	 * Add a yes-or-no column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Column name.
	 * @return ColumnDefinition
	 */
	public function boolean( string $name ): ColumnDefinition {
		return $this->column( $name, 'tinyint(1)' );
	}

	/**
	 * Add a date and time column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Column name.
	 * @return ColumnDefinition
	 */
	public function dateTime( string $name ): ColumnDefinition {
		return $this->column( $name, 'datetime' );
	}

	/**
	 * Add `created_at` and `updated_at`.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function timestamps(): void {
		$this->dateTime( 'created_at' )->useCurrent();
		$this->dateTime( 'updated_at' )->useCurrent()->useCurrentOnUpdate();
	}

	/**
	 * Index one or more columns.
	 *
	 * @since 1.0.0
	 *
	 * @param string|string[] $columns Column names, in order.
	 * @param int|null        $length  Characters to index, for a text column longer than 191.
	 * @return void
	 */
	public function index( $columns, ?int $length = null ): void {
		$this->addIndex( 'idx_', (array) $columns, $length, false );
	}

	/**
	 * Index one or more columns and refuse duplicate values.
	 *
	 * @since 1.0.0
	 *
	 * @param string|string[] $columns Column names, in order.
	 * @return void
	 */
	public function unique( $columns ): void {
		$this->addIndex( 'uq_', (array) $columns, null, true );
	}

	/**
	 * Let a column refer to the id of a row in another table.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @param string $table  Table without the WordPress prefix.
	 * @return void
	 */
	public function foreign( string $column, string $table ): void {
		$this->foreignKeys[ $column ] = $table;
	}

	/**
	 * Rename a column, keeping its definition and data.
	 *
	 * @since 1.0.0
	 *
	 * @param string $from Current name.
	 * @param string $to   New name.
	 * @return void
	 */
	public function renameColumn( string $from, string $to ): void {
		$this->renames[ $from ] = $to;
	}

	/**
	 * Drop columns and their data.
	 *
	 * @since 1.0.0
	 *
	 * @param string|string[] $columns Column names.
	 * @return void
	 */
	public function dropColumn( $columns ): void {
		$this->droppedColumns = array_merge( $this->droppedColumns, (array) $columns );
	}

	/**
	 * Drop the index that index() made for these columns.
	 *
	 * @since 1.0.0
	 *
	 * @param string|string[] $columns Column names, in order.
	 * @return void
	 */
	public function dropIndex( $columns ): void {
		$this->droppedIndexes[] = 'idx_' . implode( '_', (array) $columns );
	}

	/**
	 * Drop the index that unique() made for these columns.
	 *
	 * @since 1.0.0
	 *
	 * @param string|string[] $columns Column names, in order.
	 * @return void
	 */
	public function dropUnique( $columns ): void {
		$this->droppedIndexes[] = 'uq_' . implode( '_', (array) $columns );
	}

	/**
	 * Drop the foreign key of a column; the column stays.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @return void
	 */
	public function dropForeign( string $column ): void {
		$this->droppedForeignKeys[] = $column;
	}

	/**
	 * Get the columns to add or change.
	 *
	 * @since 1.0.0
	 *
	 * @return ColumnDefinition[]
	 */
	public function columns(): array {
		return $this->columns;
	}

	/**
	 * Get each index as SQL.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string> Index name => definition.
	 */
	public function indexes(): array {
		global $wpdb;

		$definitions = [];
		foreach ( $this->indexes as $name => $index ) {
			$columns = [];
			foreach ( $index['columns'] as $column ) {
				$columns[] = $wpdb->prepare( '%i', $column ) . ( $index['length'] === null ? '' : "({$index['length']})" );
			}

			$definitions[ $name ] = ( $index['unique'] ? 'UNIQUE KEY ' : 'KEY ' ) . $wpdb->prepare( '%i', $name ) . ' (' . implode( ', ', $columns ) . ')';
		}

		return $definitions;
	}

	/**
	 * Get the foreign keys.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string> Column => table it refers to, without prefix.
	 */
	public function foreignKeys(): array {
		return $this->foreignKeys;
	}

	/**
	 * Get the columns to rename.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string> Old name => new name.
	 */
	public function renames(): array {
		return $this->renames;
	}

	/**
	 * Get the columns to drop.
	 *
	 * @since 1.0.0
	 *
	 * @return string[]
	 */
	public function droppedColumns(): array {
		return $this->droppedColumns;
	}

	/**
	 * Get the names of the indexes to drop.
	 *
	 * @since 1.0.0
	 *
	 * @return string[]
	 */
	public function droppedIndexes(): array {
		return $this->droppedIndexes;
	}

	/**
	 * Get the columns whose foreign key is dropped.
	 *
	 * @since 1.0.0
	 *
	 * @return string[]
	 */
	public function droppedForeignKeys(): array {
		return $this->droppedForeignKeys;
	}

	/**
	 * Add a column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Column name.
	 * @param string $type SQL type.
	 * @return ColumnDefinition
	 */
	private function column( string $name, string $type ): ColumnDefinition {
		$column          = new ColumnDefinition( $this, $name, $type );
		$this->columns[] = $column;

		return $column;
	}

	/**
	 * Add an index, named after its columns.
	 *
	 * @since 1.0.0
	 *
	 * @param string   $prefix  Start of the name.
	 * @param string[] $columns Column names, in order.
	 * @param int|null $length  Characters to index, null for all.
	 * @param bool     $unique  Whether duplicates are refused.
	 * @return void
	 */
	private function addIndex( string $prefix, array $columns, ?int $length, bool $unique ): void {
		$this->indexes[ $prefix . implode( '_', $columns ) ] = [
			'columns' => $columns,
			'length'  => $length,
			'unique'  => $unique,
		];
	}
}
