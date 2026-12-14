<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core;

defined( 'ABSPATH' ) || exit;

use Exception;
use Techimium\SoloBooking\App\Exceptions\ModelNotFoundException;
use wpdb;

/**
 * A small query builder over $wpdb. Bound to a Model class (see Model::query())
 * it returns hydrated models, eager-loads relations and applies the model's
 * mass-assignment guard on writes; unbound it returns plain row objects.
 */
class QueryBuilder {

	private const OPERATORS = array( '=', '!=', '<>', '<', '<=', '>', '>=', 'LIKE', 'NOT LIKE', 'IN', 'NOT IN' );

	/** @var wpdb */
	protected $db;

	protected string $table;

	/** @var string|null Model class rows are hydrated into. */
	protected $model = null;

	protected array $columns   = array( '*' );
	protected array $wheres    = array();
	protected array $orWheres  = array();
	protected array $betweens  = array();
	protected array $orderBys  = array();
	protected array $groupBys  = array();
	protected array $eagerLoad = array();

	protected ?int $limit  = null;
	protected ?int $offset = null;

	/** @var array Values to bind, in placeholder order, filled by build_query(). */
	protected array $bindings = array();

	public function __construct() {
		global $wpdb;
		$this->db = $wpdb;
	}

	public static function query() {
		return new static();
	}

	/**
	 * Run a hand-written statement. This is the only raw-SQL escape hatch of the
	 * query layer; use %s / %d / %i placeholders with $bindings.
	 *
	 * @return mixed
	 * @throws Exception
	 */
	public static function raw( string $sql, array $bindings = array() ) {
		if ( '' === trim( $sql ) ) {
			throw new Exception( esc_html__( 'Raw SQL query cannot be empty', 'solo-booking' ) );
		}

		$instance = new static();

		if ( ! empty( $bindings ) ) {
			$sql = $instance->db->prepare( $sql, $bindings );
		}

		$isSelect = 'SELECT' === strtoupper( explode( ' ', ltrim( $sql ), 2 )[0] );
		$result   = $isSelect ? $instance->db->get_results( $sql ) : $instance->db->query( $sql );

		$instance->check_error();

		return $result;
	}

	/** Build a `%term%` LIKE pattern that matches $term literally. */
	public static function like( string $term ): string {
		global $wpdb;

		return '%' . $wpdb->esc_like( $term ) . '%';
	}

	public function table( string $table, bool $is_prefixed = false ) {
		$this->table = $is_prefixed ? $table : $this->db->prefix . $table;

		return $this;
	}

	public function get_table_name() {
		return $this->table;
	}

	/** Hydrate results into $modelClass instances and guard writes with its $fillable. */
	public function model( string $modelClass ) {
		$this->model = $modelClass;

		return $this;
	}

	/**
	 * Eager-load model relations: with('bookingType') or with(array('bookingType', 'payment')).
	 *
	 * @param string|string[] $relations
	 */
	public function with( $relations ) {
		$this->eagerLoad = array_merge( $this->eagerLoad, (array) $relations );

		return $this;
	}

	public function select( array $columns = array( '*' ) ) {
		$this->columns = $columns;

		return $this;
	}

	public function where( string $column, $operator, $value = null ) {
		return $this->addCondition( $this->wheres, $column, $operator, $value, func_num_args() );
	}

	public function or_where( string $column, $operator, $value = null ) {
		return $this->addCondition( $this->orWheres, $column, $operator, $value, func_num_args() );
	}

	public function where_date( string $column, $operator, $value = null ) {
		$this->assertIdentifier( $column );

		return $this->addCondition( $this->wheres, 'DATE(' . $column . ')', $operator, $value, func_num_args(), false );
	}

	public function where_in( string $column, array $value ) {
		return $this->where( $column, 'IN', $value );
	}

	public function where_between( string $column, $start, $end ) {
		$this->assertIdentifier( $column );

		$this->betweens[] = array( $column, $start, $end );

		return $this;
	}

	/** @param string|string[] $columns */
	public function group_by( $columns ) {
		$this->groupBys = (array) $columns;

		return $this;
	}

	public function order_by( string $column, string $order = 'DESC' ) {
		if ( ! preg_match( '/^[A-Za-z0-9_.]+$/', $column ) ) {
			throw new Exception( esc_html__( 'Invalid ORDER BY column.', 'solo-booking' ) );
		}

		$this->orderBys[] = array( $column, 'ASC' === strtoupper( $order ) ? 'ASC' : 'DESC' );

		return $this;
	}

	public function limit( int $limit ) {
		$this->limit = $limit;

		return $this;
	}

	public function offset( int $offset ) {
		$this->offset = $offset;

		return $this;
	}

	public function to_sql() {
		return $this->bind( $this->build_query() );
	}

	/** @return object|null Model instance when bound to a model, else a row object. */
	public function first() {
		$row = $this->fetch( 'get_row', $this->to_sql() );

		return $row ? $this->hydrate( array( $row ) )[0] : null;
	}

	/** @return object|null */
	public function find( $id, string $column = 'id' ) {
		return $this->where( $column, $id )->first();
	}

	/**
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

	/** @return array */
	public function get() {
		return $this->hydrate( (array) $this->fetch( 'get_results', $this->to_sql() ) );
	}

	public function all() {
		return $this->get();
	}

	/** @return array */
	public function pluck( string $column ) {
		$this->assertIdentifier( $column );

		return (array) $this->fetch( 'get_col', ( clone $this )->select( array( $column ) )->to_sql() );
	}

	/** @return array<string,int> Row count per distinct value of $column. */
	public function countBy( string $column ): array {
		$this->assertIdentifier( $column );

		$rows   = (array) $this->fetch( 'get_results', ( clone $this )->select( array( $column . ' AS value', 'COUNT(*) AS total' ) )->group_by( $column )->to_sql() );
		$counts = array();
		foreach ( $rows as $row ) {
			$counts[ $row->value ] = (int) $row->total;
		}

		return $counts;
	}

	public function paginate( int $page = 1, int $limit = 10 ) {
		if ( $limit < 1 ) {
			throw new Exception( esc_html__( 'Limit cannot be less than 1', 'solo-booking' ) );
		}

		$page    = max( 1, $page );
		$total   = $this->count();
		$results = $this->limit( $limit )->offset( ( $page - 1 ) * $limit )->get();

		return static::pageResult( $results, $total, $limit, $page );
	}

	/** The paginated response envelope, also for pages built from raw queries. */
	public static function pageResult( array $results, int $total, int $limit, int $page ): array {
		return array(
			'results'      => $results,
			'count'        => count( $results ),
			'total'        => $total,
			'limit'        => $limit,
			'current_page' => $page,
			'has_more'     => (int) ceil( $total / $limit ) > $page,
		);
	}

	public function exists(): bool {
		return $this->count() > 0;
	}

	public function count( string $column = '*' ): int {
		return (int) $this->aggregate( 'COUNT', $column );
	}

	/** @return string|null */
	public function sum( string $column ) {
		return $this->aggregate( 'SUM', $column );
	}

	/** @return string|null */
	public function avg( string $column ) {
		return $this->aggregate( 'AVG', $column );
	}

	/** @return string|null */
	public function max( string $column ) {
		return $this->aggregate( 'MAX', $column );
	}

	/** @return string|null */
	public function min( string $column ) {
		return $this->aggregate( 'MIN', $column );
	}

	/**
	 * Insert a row.
	 *
	 * @return int|false The new row's id.
	 * @throws Exception
	 */
	public function create( array $data ) {
		$data    = $this->writable( $data, true );
		$formats = array_map( array( $this, 'placeholderFor' ), array_values( $data ) );

		$id = $this->db->insert( $this->table, $data, $formats ) ? $this->db->insert_id : false;

		$this->check_error();
		$this->written();

		return $id;
	}

	/**
	 * @return int|false Rows affected.
	 * @throws Exception
	 */
	public function update( array $data ) {
		$this->assertScoped( 'update' );

		$data = $this->writable( $data );
		if ( empty( $data ) ) {
			return 0;
		}

		$assignments = array();
		$values      = array();
		foreach ( $data as $column => $value ) {
			$this->assertIdentifier( (string) $column );
			$assignments[] = '`' . $column . '` = ' . $this->placeholderFor( $value );
			if ( null !== $value ) {
				$values[] = $value;
			}
		}

		return $this->write( 'UPDATE ' . $this->table . ' SET ' . implode( ', ', $assignments ), $values );
	}

	/**
	 * @return int|false Rows deleted.
	 * @throws Exception
	 */
	public function delete() {
		$this->assertScoped( 'delete' );

		return $this->write( 'DELETE FROM ' . $this->table );
	}

	/** Build the SELECT statement, filling $this->bindings. */
	public function build_query(): string {
		return $this->compile( 'SELECT ' . implode( ', ', $this->columns ) . ' FROM ' . $this->table, true );
	}

	protected function compile( string $head, bool $tail = false ): string {
		if ( empty( $this->table ) ) {
			throw new Exception( esc_html__( 'Table name is required', 'solo-booking' ) );
		}

		$this->bindings = array();
		$sql            = $head . $this->compileWhere();

		if ( $tail ) {
			if ( ! empty( $this->groupBys ) ) {
				$sql .= ' GROUP BY ' . implode( ', ', $this->groupBys );
			}

			if ( ! empty( $this->orderBys ) ) {
				$orders = array();
				foreach ( $this->orderBys as [ $column, $direction ] ) {
					$orders[] = $column . ' ' . $direction;
				}
				$sql .= ' ORDER BY ' . implode( ', ', $orders );
			}

			if ( null !== $this->limit ) {
				$sql             .= ' LIMIT %d';
				$this->bindings[] = $this->limit;
			}

			if ( null !== $this->offset ) {
				$sql             .= ' OFFSET %d';
				$this->bindings[] = $this->offset;
			}
		}

		return $sql . ';';
	}

	/** `(a AND b) OR (c) OR (d)`: OR conditions are alternatives to the AND group as a whole. */
	protected function compileWhere(): string {
		$and = array_map( array( $this, 'compile_condition' ), $this->wheres );

		foreach ( $this->betweens as [ $column, $start, $end ] ) {
			$and[] = '( ' . $column . ' BETWEEN ' . $this->placeholderFor( $start ) . ' AND ' . $this->placeholderFor( $end ) . ' )';
			array_push( $this->bindings, $start, $end );
		}

		$or = array();
		foreach ( $this->orWheres as $condition ) {
			$or[] = '(' . $this->compile_condition( $condition ) . ')';
		}

		if ( ! empty( $and ) && ! empty( $or ) ) {
			array_unshift( $or, '(' . implode( ' AND ', $and ) . ')' );
		} elseif ( ! empty( $and ) ) {
			return ' WHERE ' . implode( ' AND ', $and );
		}

		return empty( $or ) ? '' : ' WHERE ' . implode( ' OR ', $or );
	}

	/** Compile one [column, operator, value] condition and register its bindings. */
	protected function compile_condition( array $condition ): string {
		[ $column, $operator, $value ] = $condition;

		if ( null === $value ) {
			if ( '=' === $operator ) {
				return $column . ' IS NULL';
			}

			if ( '!=' === $operator || '<>' === $operator ) {
				return $column . ' IS NOT NULL';
			}

			throw new Exception( esc_html__( 'NULL can only be compared with =, != or <>.', 'solo-booking' ) );
		}

		if ( 'IN' === $operator || 'NOT IN' === $operator ) {
			if ( ! is_array( $value ) ) {
				throw new Exception( esc_html__( 'IN requires an array of values.', 'solo-booking' ) );
			}

			// `IN ()` is invalid SQL; an empty set matches nothing (NOT IN: everything).
			if ( empty( $value ) ) {
				return 'IN' === $operator ? '0 = 1' : '1 = 1';
			}

			$this->bindings = array_merge( $this->bindings, array_values( $value ) );

			return $column . ' ' . $operator . ' (' . implode( ',', array_map( array( $this, 'placeholderFor' ), $value ) ) . ')';
		}

		$this->bindings[] = $value;

		return $column . ' ' . $operator . ' ' . $this->placeholderFor( $value );
	}

	/** Identifiers cannot be bound via prepare(), so only `column` or `table.column` are accepted. */
	protected function assertIdentifier( string $identifier ): void {
		if ( ! preg_match( '/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?$/', $identifier ) ) {
			throw new Exception( esc_html__( 'Invalid column name.', 'solo-booking' ) );
		}
	}

	protected function normalizeOperator( $operator ): string {
		$normalized = strtoupper( (string) preg_replace( '/\s+/', ' ', trim( (string) $operator ) ) );

		if ( ! in_array( $normalized, self::OPERATORS, true ) ) {
			throw new Exception( esc_html__( 'Invalid comparison operator.', 'solo-booking' ) );
		}

		return $normalized;
	}

	/** An update/delete with no condition would hit every row. */
	protected function assertScoped( string $action ): void {
		if ( empty( $this->wheres ) && empty( $this->orWheres ) && empty( $this->betweens ) ) {
			/* translators: %s = "update" or "delete" */
			throw new Exception( esc_html( sprintf( __( 'Refusing to %s without a WHERE condition.', 'solo-booking' ), $action ) ) );
		}
	}

	protected function check_error() {
		$error = $this->db->last_error;

		if ( ! empty( $error ) ) {
			// Read before __(): translation lookups may run queries that reset last_error.
			/* translators: %s = database error message */
			throw new Exception( esc_html( sprintf( __( 'Database error: %s', 'solo-booking' ), $error ) ) );
		}
	}

	/**
	 * @param string|null $operator Pass-through of where()'s second argument.
	 * @param int         $argCount func_num_args() of the caller: 2 means `where(col, value)`.
	 */
	private function addCondition( array &$target, string $column, $operator, $value, int $argCount, bool $validate = true ) {
		if ( 2 === $argCount ) {
			$value    = $operator;
			$operator = '=';
		}

		if ( $validate ) {
			$this->assertIdentifier( $column );
		}

		$target[] = array( $column, $this->normalizeOperator( $operator ), $value );

		return $this;
	}

	private function bind( string $sql ): string {
		return empty( $this->bindings ) ? $sql : $this->db->prepare( $sql, $this->bindings );
	}

	/** @return mixed */
	private function aggregate( string $aggregate, string $column ) {
		if ( '*' !== $column ) {
			$this->assertIdentifier( $column );
		}

		return $this->fetch( 'get_var', ( clone $this )->select( array( $aggregate . '(' . $column . ')' ) )->to_sql() );
	}

	/** @return mixed */
	private function fetch( string $method, string $sql ) {
		$result = $this->db->$method( $sql );

		$this->check_error();

		return $result;
	}

	/** @return int|false */
	private function write( string $head, array $values = array() ) {
		$sql      = $this->compile( $head );
		$bindings = array_merge( $values, $this->bindings );

		$result = $this->db->query( empty( $bindings ) ? $sql : $this->db->prepare( $sql, $bindings ) );

		$this->check_error();
		$this->written();

		return $result;
	}

	private function placeholderFor( $value ): string {
		if ( is_null( $value ) ) {
			return 'NULL';
		}

		return is_int( $value ) ? '%d' : ( is_float( $value ) ? '%f' : '%s' );
	}

	private function writable( array $data, bool $creating = false ): array {
		return $this->model ? $this->model::forStorage( $data, $creating ) : $data;
	}

	private function written(): void {
		if ( $this->model ) {
			$this->model::written();
		}
	}

	private function hydrate( array $rows ): array {
		if ( ! $this->model ) {
			return $rows;
		}

		$models = array_map( array( $this->model, 'newFromRow' ), $rows );

		if ( ! empty( $this->eagerLoad ) ) {
			$this->model::loadRelations( $models, array_unique( $this->eagerLoad ) );
		}

		return $models;
	}
}
