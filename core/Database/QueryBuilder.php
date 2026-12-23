<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database;

defined( 'ABSPATH' ) || exit;

use BadMethodCallException;
use Exception;
use Techimium\SoloBooking\Core\Database\Concerns\AggregatesRows;
use Techimium\SoloBooking\Core\Database\Concerns\BuildsConditions;
use Techimium\SoloBooking\Core\Database\Concerns\CompilesSql;
use Techimium\SoloBooking\Core\Database\Concerns\PaginatesRows;
use Techimium\SoloBooking\Core\Database\Concerns\QueriesRelations;
use Techimium\SoloBooking\Core\Database\Concerns\WritesRows;
use Techimium\SoloBooking\Core\Exceptions\ModelNotFoundException;
use wpdb;

/**
 * A small query builder over $wpdb. Bound to a Model class (see Model::query())
 * it returns hydrated models, eager-loads relations and applies the model's
 * mass-assignment guard on writes; unbound it returns plain row objects.
 *
 * @since 1.0.0
 */
class QueryBuilder {

	use BuildsConditions;
	use QueriesRelations;
	use CompilesSql;
	use AggregatesRows;
	use PaginatesRows;
	use WritesRows;

	/**
	 * Operators where() accepts.
	 *
	 * @since 1.0.0
	 */
	private const OPERATORS = [ '=', '!=', '<>', '<', '<=', '>', '>=', 'LIKE', 'NOT LIKE', 'IN', 'NOT IN' ];

	/**
	 * WordPress database object.
	 *
	 * @since 1.0.0
	 * @var wpdb
	 */
	protected $db;

	/**
	 * Table with prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected string $table;

	/**
	 * Model class that rows become, null for plain objects.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	protected $model = null;

	/**
	 * Columns to select.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	protected array $columns = [ '*' ];

	/**
	 * Conditions joined with AND.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	protected array $wheres = [];

	/**
	 * Alternatives to the AND conditions.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	protected array $orWheres = [];

	/**
	 * BETWEEN conditions.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	protected array $betweens = [];

	/**
	 * Conditions on groups.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	protected array $havings = [];

	/**
	 * Extra select expressions with their values.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	protected array $selectRaw = [];

	/**
	 * Relations to count.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	protected array $withCounts = [];

	/**
	 * Order, first one first.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	protected array $orderBys = [];

	/**
	 * Columns to group by.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	protected array $groupBys = [];

	/**
	 * Relations to load.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	protected array $eagerLoad = [];

	/**
	 * Most rows to return.
	 *
	 * @since 1.0.0
	 * @var int|null
	 */
	protected ?int $limit = null;

	/**
	 * Rows to skip.
	 *
	 * @since 1.0.0
	 * @var int|null
	 */
	protected ?int $offset = null;

	/**
	 * Values for the placeholders in order, filled by buildQuery().
	 *
	 * @since 1.0.0
	 * @var array
	 */
	protected array $bindings = [];

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 */
	public function __construct() {
		global $wpdb;
		$this->db = $wpdb;
	}

	/**
	 * Start a query.
	 *
	 * @since 1.0.0
	 *
	 * @return self
	 */
	public static function query(): self {
		return new static();
	}

	/**
	 * Forward unknown methods to the bound model's `scopeName( $query, ...$args )`.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name      Name of a scope without "scope".
	 * @param array  $arguments Arguments of the call.
	 * @return mixed
	 */
	public function __call( string $name, array $arguments ) {
		$scope = 'scope' . ucfirst( $name );

		if ( $this->model && method_exists( $this->model, $scope ) ) {
			$result = $this->model::$scope( $this, ...$arguments );

			return $result instanceof self ? $result : $this;
		}

		throw new BadMethodCallException( esc_html( sprintf( 'Call to undefined query method "%s".', $name ) ) );
	}

	/**
	 * Run a hand-written statement. This is the only raw-SQL escape hatch of the
	 * query layer; use %s / %d / %i placeholders with $bindings.
	 *
	 * @since 1.0.0
	 *
	 * @param string $sql      SQL with placeholders.
	 * @param array  $bindings Values for the placeholders, in order.
	 * @return mixed
	 * @throws Exception
	 */
	public static function raw( string $sql, array $bindings = [] ) {
		if ( '' === trim( $sql ) ) {
			throw new Exception( esc_html__( 'Raw SQL query cannot be empty', 'solo-booking' ) );
		}

		$instance = new static();

		if ( ! empty( $bindings ) ) {
			$sql = $instance->db->prepare( $sql, $bindings );
		}

		$isSelect = 'SELECT' === strtoupper( explode( ' ', ltrim( $sql ), 2 )[0] );
		$result   = $isSelect ? $instance->db->get_results( $sql ) : $instance->db->query( $sql );

		$instance->checkError();

		return $result;
	}

	/**
	 * Build a `%term%` LIKE pattern that matches $term literally.
	 *
	 * @since 1.0.0
	 *
	 * @param string $term Text to look for.
	 * @return string
	 */
	public static function like( string $term ): string {
		global $wpdb;

		return '%' . $wpdb->esc_like( $term ) . '%';
	}

	/**
	 * Set the table.
	 *
	 * @since 1.0.0
	 *
	 * @param string $table      Table name.
	 * @param bool   $isPrefixed Whether the name already has the WordPress prefix.
	 * @return self
	 */
	public function table( string $table, bool $isPrefixed = false ): self {
		$this->table = $isPrefixed ? $table : $this->db->prefix . $table;

		return $this;
	}

	/**
	 * Get the table's name with prefix.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getTableName(): string {
		return $this->table;
	}

	/**
	 * Hydrate results into $modelClass instances and guard writes with its $fillable.
	 *
	 * @since 1.0.0
	 *
	 * @param string $modelClass Model class.
	 * @return self
	 */
	public function model( string $modelClass ): self {
		$this->model = $modelClass;

		return $this;
	}

	/**
	 * Set the columns to select.
	 *
	 * @since 1.0.0
	 *
	 * @param array $columns Column names.
	 * @return self
	 */
	public function select( array $columns = [ '*' ] ): self {
		$this->columns = $columns;

		return $this;
	}

	/**
	 * Apply $then when $condition is truthy, else $otherwise.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed         $condition The condition.
	 * @param callable      $then      Receives the query when the condition holds.
	 * @param callable|null $otherwise Receives the query when it does not.
	 * @return self
	 */
	public function when( $condition, callable $then, ?callable $otherwise = null ): self {
		if ( $condition ) {
			$then( $this, $condition );
		} elseif ( null !== $otherwise ) {
			$otherwise( $this, $condition );
		}

		return $this;
	}

	/**
	 * Order by the column $key maps to in $allowed (default: the model's $sortable).
	 * Unknown keys change nothing. Model-mapped sorts add an `id` tie-break so pages are stable.
	 *
	 * @since 1.0.0
	 *
	 * @param string|null $key       Sort key from the request.
	 * @param string|null $direction 'asc' or 'desc'.
	 * @param array|null  $allowed   Sort keys => columns, null for the model's own.
	 * @return self
	 */
	public function sortBy( ?string $key, ?string $direction = 'asc', ?array $allowed = null ): self {
		$map    = $allowed ?? ( $this->model ? $this->model::sortable() : [] );
		$column = null !== $key ? ( $map[ $key ] ?? null ) : null;

		if ( null === $column ) {
			return $this;
		}

		$direction = 'desc' === strtolower( (string) $direction ) ? 'DESC' : 'ASC';
		$this->orderBy( $column, $direction );

		if ( null === $allowed && 'id' !== $column ) {
			$this->orderBy( 'id', $direction );
		}

		return $this;
	}

	/**
	 * Add a raw aggregate expression to the select list; values go in $bindings (%s / %d).
	 *
	 * @since 1.0.0
	 *
	 * @param string $expression SQL written by a developer, never request text.
	 * @param array  $bindings   Values for the placeholders, in order.
	 * @return self
	 */
	public function selectRaw( string $expression, array $bindings = [] ): self {
		$this->selectRaw[] = [ $expression, $bindings ];

		return $this;
	}

	/**
	 * Group the rows.
	 *
	 * @since 1.0.0
	 *
	 * @param string|string[] $columns Column names.
	 * @return self
	 */
	public function groupBy( $columns ): self {
		$columns = (array) $columns;
		array_map( [ $this, 'assertIdentifier' ], $columns );
		$this->groupBys = $columns;

		return $this;
	}

	/**
	 * Add an order.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @param string $order  'ASC' or 'DESC'.
	 * @return self
	 */
	public function orderBy( string $column, string $order = 'DESC' ): self {
		if ( ! preg_match( '/^[A-Za-z0-9_.]+$/', $column ) ) {
			throw new Exception( esc_html__( 'Invalid ORDER BY column.', 'solo-booking' ) );
		}

		$this->orderBys[] = [ $column, 'ASC' === strtoupper( $order ) ? 'ASC' : 'DESC' ];

		return $this;
	}

	/**
	 * Append a developer-written ORDER BY expression (never request text); values go in
	 * $bindings (%s / %d). Dropped by count()/paginate() totals, kept by chunk().
	 *
	 * @since 1.0.0
	 *
	 * @param string $expression SQL written by a developer, never request text.
	 * @param array  $bindings   Values for the placeholders, in order.
	 * @return self
	 */
	public function orderByRaw( string $expression, array $bindings = [] ): self {
		$this->orderBys[] = [ $expression, '', array_values( $bindings ) ];

		return $this;
	}

	/**
	 * Set the most rows to return.
	 *
	 * @since 1.0.0
	 *
	 * @param int $limit Most rows to return.
	 * @return self
	 */
	public function limit( int $limit ): self {
		$this->limit = $limit;

		return $this;
	}

	/**
	 * Set the rows to skip.
	 *
	 * @since 1.0.0
	 *
	 * @param int $offset Rows to skip.
	 * @return self
	 */
	public function offset( int $offset ): self {
		$this->offset = $offset;

		return $this;
	}

	/**
	 * Get the first row, null when there is none.
	 *
	 * @since 1.0.0
	 *
	 * @return object|null Model instance when bound to a model, else a row object.
	 */
	public function first() {
		$row = $this->fetch( 'get_row', $this->toSql() );

		return $row ? $this->hydrate( [ $row ] )[0] : null;
	}

	/**
	 * Find a row by a column's value, null when there is none.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed  $id     Id of the record.
	 * @param string $column Column name.
	 * @return object|null
	 */
	public function find( $id, string $column = 'id' ) {
		return $this->where( $column, $id )->first();
	}

	/**
	 * Find a row by a column's value.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed  $id     Id of the record.
	 * @param string $column Column name.
	 * @return object
	 * @throws ModelNotFoundException
	 */
	public function findOrFail( $id, string $column = 'id' ) {
		$record = $this->find( $id, $column );

		if ( ! $record ) {
			throw new ModelNotFoundException( esc_html( $this->model ? $this->model::notFoundMessage() : __( 'Record not found.', 'solo-booking' ) ) );
		}

		return $record;
	}

	/**
	 * Get every matching row.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function get(): array {
		return $this->hydrate( (array) $this->fetch( 'get_results', $this->toSql() ) );
	}

	/**
	 * Get every matching row.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function all(): array {
		return $this->get();
	}

	/**
	 * Throw when the last statement failed.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	protected function checkError(): void {
		$error = $this->db->last_error;

		if ( ! empty( $error ) ) {
			// Read before __(): translation lookups may run queries that reset last_error.
			/* translators: %s = database error message */
			throw new Exception( esc_html( sprintf( __( 'Database error: %s', 'solo-booking' ), $error ) ) );
		}
	}

	/**
	 * Run a read on the database object.
	 *
	 * @since 1.0.0
	 *
	 * @param string $method Method of wpdb, such as get_results.
	 * @param string $sql    SQL with placeholders.
	 * @return mixed
	 */
	private function fetch( string $method, string $sql ) {
		$result = $this->db->$method( $sql );

		$this->checkError();

		return $result;
	}

	/**
	 * Turn rows into models and load their relations.
	 *
	 * @since 1.0.0
	 *
	 * @param array $rows Raw rows.
	 * @return array
	 */
	private function hydrate( array $rows ): array {
		if ( ! $this->model ) {
			return $rows;
		}

		$models = array_map( [ $this->model, 'newFromRow' ], $rows );

		foreach ( $this->withCounts as [ $alias ] ) {
			foreach ( $models as $model ) {
				$model->$alias = (int) $model->$alias;
			}
		}

		if ( ! empty( $this->eagerLoad ) ) {
			$this->model::loadRelations( $models, array_unique( $this->eagerLoad ) );
		}

		return $models;
	}
}
