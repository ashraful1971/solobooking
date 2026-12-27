<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database\Schema;

defined( 'ABSPATH' ) || exit;

/**
 * One column of a table, described with chained methods.
 *
 * @since 1.0.0
 */
final class ColumnDefinition {

	/**
	 * Table the column is defined in; receives its indexes and foreign keys.
	 *
	 * @since 1.0.0
	 * @var Blueprint
	 */
	private Blueprint $table;

	/**
	 * Column name.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private string $name;

	/**
	 * SQL type.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private string $type;

	/**
	 * Whether the column may be empty.
	 *
	 * @since 1.0.0
	 * @var bool
	 */
	private bool $nullable = false;

	/**
	 * What follows the type and NULL: the default and the like, as SQL.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private string $extra = '';

	/**
	 * Whether an existing column is changed instead of a new one added.
	 *
	 * @since 1.0.0
	 * @var bool
	 */
	private bool $change = false;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param Blueprint $table Table the column is defined in.
	 * @param string    $name  Column name.
	 * @param string    $type  SQL type.
	 */
	public function __construct( Blueprint $table, string $name, string $type ) {
		$this->table = $table;
		$this->name  = $name;
		$this->type  = $type;
	}

	/**
	 * Allow no value.
	 *
	 * @since 1.0.0
	 *
	 * @return self
	 */
	public function nullable(): self {
		$this->nullable = true;

		return $this;
	}

	/**
	 * Set the value a row gets when none is given.
	 *
	 * @since 1.0.0
	 *
	 * @param string|int|bool $value The default.
	 * @return self
	 */
	public function default( $value ): self {
		global $wpdb;

		$this->extra .= ' DEFAULT ' . ( is_string( $value ) ? $wpdb->prepare( '%s', $value ) : (int) $value );

		return $this;
	}

	/**
	 * Use the current time as the default.
	 *
	 * @since 1.0.0
	 *
	 * @return self
	 */
	public function useCurrent(): self {
		$this->extra .= ' DEFAULT CURRENT_TIMESTAMP';

		return $this;
	}

	/**
	 * Set the current time whenever the row changes.
	 *
	 * @since 1.0.0
	 *
	 * @return self
	 */
	public function useCurrentOnUpdate(): self {
		$this->extra .= ' ON UPDATE CURRENT_TIMESTAMP';

		return $this;
	}

	/**
	 * Number rows automatically.
	 *
	 * @since 1.0.0
	 *
	 * @return self
	 */
	public function autoIncrement(): self {
		$this->extra .= ' AUTO_INCREMENT';

		return $this;
	}

	/**
	 * Change the existing column to this definition.
	 *
	 * @since 1.0.0
	 *
	 * @return self
	 */
	public function change(): self {
		$this->change = true;

		return $this;
	}

	/**
	 * Index the column.
	 *
	 * @since 1.0.0
	 *
	 * @return self
	 */
	public function index(): self {
		$this->table->index( $this->name );

		return $this;
	}

	/**
	 * Index the column and refuse duplicate values.
	 *
	 * @since 1.0.0
	 *
	 * @return self
	 */
	public function unique(): self {
		$this->table->unique( $this->name );

		return $this;
	}

	/**
	 * Let the column refer to the id of a row in another table. A row that is referred to cannot be deleted.
	 *
	 * @since 1.0.0
	 *
	 * @param string $table Table without the WordPress prefix.
	 * @return self
	 */
	public function constrained( string $table ): self {
		$this->table->foreign( $this->name, $table );

		return $this->index();
	}

	/**
	 * Get the column name.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function name(): string {
		return $this->name;
	}

	/**
	 * Whether change() was called.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function isChange(): bool {
		return $this->change;
	}

	/**
	 * Get the definition as SQL, without the name.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function toSql(): string {
		return $this->type . ( $this->nullable ? ' NULL' : ' NOT NULL' ) . $this->extra;
	}
}
