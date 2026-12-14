<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core;

defined( 'ABSPATH' ) || exit;

use Exception;
use wpdb;

/**
 * Class QueryBuilder
 *
 * A lightweight query builder for interacting with WordPress's $wpdb.
 */
class QueryBuilder {

	private const OPERATORS = array( '=', '!=', '<>', '<', '<=', '>', '>=', 'LIKE', 'NOT LIKE', 'IN', 'NOT IN' );

	/**
	 * @var wpdb
	 */
	protected $db;

	/**
	 * @var string
	 */
	protected string $query = '';

	/**
	 * @var string
	 */
	protected string $table;

	/**
	 * @var array
	 */
	protected array $select_clauses        = array( '*' );
	protected array $join_clauses          = array();
	protected array $set_clauses           = array();
	protected array $where_clauses         = array();
	protected array $where_between_clauses = array();
	protected array $or_where_clauses      = array();
	protected array $order_by_clauses      = array();
	protected array $group_by_clauses      = array();
	protected array $having_clauses        = array();
	protected array $or_having_clauses     = array();

	/**
	 * @var int
	 */
	protected int $limit;

	/**
	 * @var int
	 */
	protected int $offset;

	/**
	 * @var array
	 */
	protected array $bindings = array();

	/**
	 * QueryBuilder constructor.
	 */
	public function __construct() {
		global $wpdb;
		$this->db = $wpdb;
	}

	/**
	 * Create a new instance.
	 *
	 * @return static
	 */
	public static function query() {
		return new static();
	}

	/**
	 * Run a raw SQL query (Must contain only named placeholders).
	 *
	 * @param string $sql
	 * @param array  $bindings
	 * @return mixed
	 * @throws Exception
	 */
	public static function raw( string $sql, array $bindings = array() ) {
		if ( empty( $sql ) ) {
			throw new Exception( __( 'Raw SQL query cannot be empty', 'solo-booking' ) );
		}

		$instance = new static();

		$prepared_sql = $instance->prepare( $sql, $bindings );

		// Decide type of query by inspecting it
		$command = strtoupper( explode( ' ', trim( $sql ), 2 )[0] );

		switch ( $command ) {
			case 'SELECT':
				$result = $instance->db->get_results( $prepared_sql );
				break;
			case 'INSERT':
			case 'UPDATE':
			case 'DELETE':
			default:
				$result = $instance->db->query( $prepared_sql );
				break;
		}

		$instance->check_error();

		return $result;
	}


	/**
	 * Set the table for the query.
	 *
	 * @param string $table
	 * @param bool   $is_prefixed
	 * @return $this
	 */
	public function table( string $table, bool $is_prefixed = false ) {
		$this->table = ! $is_prefixed ? $this->db->prefix . $table : $table;

		return $this;
	}

	/**
	 * Get the table name for the query.
	 *
	 * @return string
	 */
	public function get_table_name() {
		return $this->table;
	}

	/**
	 * Set selected columns.
	 *
	 * @param array $columns
	 * @return $this
	 */
	public function select( array $columns = array( '*' ) ) {
		$this->select_clauses = $columns;

		return $this;
	}

	/**
	 * Add a JOIN clause.
	 *
	 * @param string $table
	 * @param string $first
	 * @param string $second
	 * @param string $type
	 * @return $this
	 */
	public function join( string $table, string $first, string $second, string $type = 'INNER' ) {
		$this->assertIdentifier( $table );
		$this->assertIdentifier( $first );
		$this->assertIdentifier( $second );

		$table                = $this->db->prefix . $table;
		$this->join_clauses[] = strtoupper( $type ) . ' JOIN ' . $table . ' ON ' . $first . ' = ' . $second;

		return $this;
	}

	/**
	 * Add a JOIN clause using raw SQL condition.
	 *
	 * @param string $table Table name
	 * @param string $type Join type (INNER, LEFT, RIGHT, CROSS)
	 * @param string $raw_condition Raw SQL condition
	 *
	 * @return $this
	 */
	public function join_raw( string $table, string $type, string $raw_condition ) {
		$table                = $this->db->prefix . $table;
		$this->join_clauses[] = strtoupper( $type ) . ' JOIN ' . $table . ' ON ' . $raw_condition;

		return $this;
	}

	/**
	 * Add Inner Join
	 *
	 * @param string $table
	 * @param string $first
	 * @param string $second
	 * @return $this
	 */
	public function inner_join( string $table, string $first, string $second ) {
		return $this->join( $table, $first, $second, 'INNER' );
	}

	/**
	 * Add Left Join
	 *
	 * @param string $table
	 * @param string $first
	 * @param string $second
	 * @return $this
	 */
	public function left_join( string $table, string $first, string $second ) {
		return $this->join( $table, $first, $second, 'LEFT' );
	}

	/**
	 * Add Right Join
	 *
	 * @param string $table
	 * @param string $first
	 * @param string $second
	 * @return $this
	 */
	public function right_join( string $table, string $first, string $second ) {
		return $this->join( $table, $first, $second, 'RIGHT' );
	}


	/**
	 * Add a WHERE condition.
	 *
	 * @param string     $column
	 * @param mixed      $operator
	 * @param mixed|null $value
	 * @return $this
	 */
	public function where( string $column, $operator, $value = null ) {
		if ( count( func_get_args() ) === 2 ) {
			$value    = $operator;
			$operator = '=';
		}

		$this->assertIdentifier( $column );

		$this->where_clauses[] = array( $column, $this->normalizeOperator( $operator ), $value );

		return $this;
	}

	/**
	 * Add a WHERE date condition.
	 *
	 * @param string     $column
	 * @param mixed      $operator
	 * @param mixed|null $value
	 * @return $this
	 */
	public function where_date( string $column, $operator, $value = null ) {
		if ( count( func_get_args() ) === 2 ) {
			$value    = $operator;
			$operator = '=';
		}

		$this->assertIdentifier( $column );

		$this->where_clauses[] = array( 'DATE(' . $column . ')', $this->normalizeOperator( $operator ), $value );

		return $this;
	}

	/**
	 * Add an AND WHERE BEETWEN condition.
	 * Add a WHERE IN condition.
	 *
	 * @param string $column
	 * @param array  $value
	 * @return $this
	 */
	public function where_in( string $column, array $value ) {
		return $this->where( $column, 'IN', $value );
	}

	/*
	Add an AND WHERE BEETWEN condition.
	 * @param string $column
	 * @param mixed $start
	 * @param mixed $end
	 *
	 * @return static
	 */
	public function where_between( string $column, $start, $end ) {
		$this->assertIdentifier( $column );

		$this->where_between_clauses[] = array( $column, $start, $end );

		return $this;
	}

	/**
	 * Add an OR WHERE condition. Each OR condition is its own parenthesised
	 * alternative to the AND-ed where conditions taken together:
	 * `(w1 AND w2) OR (o1) OR (o2)`.
	 *
	 * @param string     $column
	 * @param mixed      $operator
	 * @param mixed|null $value
	 * @return $this
	 */
	public function or_where( string $column, $operator, $value = null ) {
		if ( count( func_get_args() ) === 2 ) {
			$value    = $operator;
			$operator = '=';
		}

		$this->assertIdentifier( $column );

		$this->or_where_clauses[] = array( $column, $this->normalizeOperator( $operator ), $value );

		return $this;
	}

	/**
	 * Add GROUP BY clause.
	 *
	 * @param string|array $columns
	 * @return $this
	 */
	public function group_by( $columns ) {
		if ( is_string( $columns ) ) {
			$columns = array( $columns );
		}

		$this->group_by_clauses = $columns;

		return $this;
	}

	/**
	 * Add HAVING clause.
	 *
	 * @param string     $column
	 * @param mixed      $operator
	 * @param mixed|null $value
	 * @return $this
	 */
	public function having( string $column, $operator, $value = null ) {
		if ( count( func_get_args() ) === 2 ) {
			$value    = $operator;
			$operator = '=';
		}

		$this->assertIdentifier( $column );

		$this->having_clauses[] = array( $column, $this->normalizeOperator( $operator ), $value );

		return $this;
	}

	/**
	 * Add ORHAVING clause.
	 *
	 * @param string     $column
	 * @param mixed      $operator
	 * @param mixed|null $value
	 * @return $this
	 */
	public function or_having( string $column, $operator, $value = null ) {
		if ( func_num_args() === 2 ) {
			$value    = $operator;
			$operator = '=';
		}

		$this->assertIdentifier( $column );

		$this->or_having_clauses[] = array( $column, $this->normalizeOperator( $operator ), $value );

		return $this;
	}



	/**
	 * Add ORDER BY clause.
	 *
	 * @param string $column
	 * @param string $order
	 * @return $this
	 */
	public function order_by( string $column, string $order = 'DESC' ) {
		// Identifiers can't be bound via prepare(); constrain them here so the
		// builder stays injection-safe even if a caller ever forwards input.
		if ( ! preg_match( '/^[A-Za-z0-9_.]+$/', $column ) ) {
			throw new Exception( __( 'Invalid ORDER BY column.', 'solo-booking' ) );
		}

		$order                    = strtoupper( $order ) === 'ASC' ? 'ASC' : 'DESC';
		$this->order_by_clauses[] = array( $column, $order );

		return $this;
	}

	/**
	 * Set query limit.
	 *
	 * @param int $limit
	 * @return $this
	 */
	public function limit( int $limit ) {
		$this->limit = $limit;

		return $this;
	}

	/**
	 * Set query offset.
	 *
	 * @param int $offset
	 * @return $this
	 */
	public function offset( int $offset ) {
		$this->offset = $offset;

		return $this;
	}

	private function bind( string $sql ): string {
		return empty( $this->bindings ) ? $sql : $this->db->prepare( $sql, $this->bindings );
	}

	/**
	 * Get the prepared SQL query.
	 *
	 * @return string
	 */
	public function to_sql() {
		return $this->bind( $this->build_query() );
	}

	/**
	 * Get the first result row.
	 *
	 * @return object|null
	 * @throws Exception
	 */
	public function first() {
		$sql    = $this->bind( $this->build_query() );
		$result = $this->db->get_row( $sql );

		$this->check_error();

		return $result;
	}

	/**
	 * Find by primary key (assumes `ID` column).
	 *
	 * @param mixed $id
	 * @return object|null
	 * @throws Exception
	 */
	public function find( $id, $columns = 'ID' ) {
		return $this->where( $columns, $id )->first();
	}

	/**
	 * Get all matching results.
	 *
	 * @return array
	 * @throws Exception
	 */
	public function get() {
		$sql    = $this->bind( $this->build_query() );
		$result = $this->db->get_results( $sql );

		$this->check_error();

		return $result;
	}

	/**
	 * Alias for get().
	 *
	 * @return array
	 */
	public function all() {
		return $this->get();
	}

	/**
	 * Paginate results.
	 *
	 * @param int $page
	 * @param int $limit
	 * @return array
	 */
	public function paginate( int $page = 1, int $limit = 10 ) {
		if ( $limit < 1 ) {
			throw new Exception( __( 'Limit cannot be less than 1', 'solo-booking' ) );
		}

		$data        = array();
		$query_obj   = clone $this;
		$total_count = $query_obj->count();

		$offset          = ( (int) $page - 1 ) * $limit;
		$data['results'] = $this->limit( $limit )->offset( $offset )->get();

		$data['count']        = count( $data['results'] );
		$data['total']        = $total_count;
		$data['limit']        = $limit;
		$data['current_page'] = $page;
		$data['has_more']     = (int) ceil( $total_count / $limit ) > $page;

		return $data;
	}

	/**
	 * Count the total matching records.
	 *
	 * @return int
	 * @throws Exception
	 */
	public function count( string $column = '*' ) {
		if ( '*' !== $column ) {
			$this->assertIdentifier( $column );
		}

		$this->select( array( "COUNT({$column})" ) );
		$sql    = $this->bind( $this->build_query() );
		$result = (int) $this->db->get_var( $sql );

		$this->check_error();

		return $result;
	}

	/**
	 * Sum a numeric column.
	 *
	 * @param string $column
	 * @return float|int|null
	 * @throws Exception
	 */
	public function sum( string $column ) {
		$this->assertIdentifier( $column );
		$this->select( array( 'SUM(' . $column . ')' ) );
		$sql = $this->bind( $this->build_query() );

		$result = $this->db->get_var( $sql );

		$this->check_error();

		return $result;
	}

	/**
	 * Average a numeric column.
	 *
	 * @param string $column
	 * @return float|int|null
	 * @throws Exception
	 */
	public function avg( string $column ) {
		$this->assertIdentifier( $column );
		$this->select( array( 'AVG(' . $column . ')' ) );
		$sql = $this->bind( $this->build_query() );

		$result = $this->db->get_var( $sql );

		$this->check_error();

		return $result;
	}

	/**
	 * Max value of a column.
	 *
	 * @param string $column
	 * @return float|int|null
	 */
	public function max( string $column ) {
		$this->assertIdentifier( $column );
		$this->select( array( 'MAX(' . $column . ')' ) );
		$sql = $this->bind( $this->build_query() );

		return $this->db->get_var( $sql );
	}

	/**
	 * Min value of a column.
	 *
	 * @param string $column
	 * @return float|int|null
	 */
	public function min( string $column ) {
		$this->assertIdentifier( $column );
		$this->select( array( 'MIN(' . $column . ')' ) );
		$sql = $this->bind( $this->build_query() );

		return $this->db->get_var( $sql );
	}

	/**
	 * Insert a new record.
	 *
	 * @param array $data
	 * @return int|false
	 * @throws Exception
	 */
	public function create( $data ) {
		$formats = array_map(
			function ( $value ) {
				return $this->get_placeholder_by_value( $value );
			},
			array_values( $data )
		);

		$id = $this->db->insert( $this->table, $data, $formats )
			? $this->db->insert_id
			: false;

		$this->check_error();

		return $id;
	}

	/**
	 * Insert a multiple records.
	 *
	 * @param array $data
	 * @return bool
	 * @throws Exception
	 */
	public function insert( array $data ) {
		if ( empty( $data ) || ! isset( $data[0] ) ) {
			throw new Exception( __( 'Data for insert cannot be empty', 'solo-booking' ) );
		}

		$columns = array_keys( $data[0] );
		array_map( array( $this, 'assertIdentifier' ), $columns );

		$value_sets = array();
		$bindings   = array();

		foreach ( $data as $data_item ) {
			$placeholders = array();

			foreach ( $data_item as $key => $value ) {
				$placeholders[] = $this->get_placeholder_by_value( $value );
				$bindings[]     = $value;
			}

			$value_sets[] = '(' . implode( ',', $placeholders ) . ')';
		}

		$sql = 'INSERT INTO ' . $this->table . ' (' . implode( ',', $columns ) . ') VALUES ' . implode( ',', $value_sets );

		$prepared_sql = $this->db->prepare( $sql, $bindings );

		$is_success = $this->db->query( $prepared_sql );

		$this->check_error();

		return $is_success;
	}

	/**
	 * Update existing record(s).
	 *
	 * @param array $data
	 * @return int|false Number of rows affected or false on failure
	 * @throws Exception
	 */
	public function update( array $data ) {
		$this->assertScoped( 'update' );

		$this->set_clauses = $data;

		$sql    = $this->bind( $this->build_query( 'update' ) );
		$result = $this->db->query( $sql );

		$this->check_error();

		return $result;
	}

	/**
	 * Delete matching records.
	 *
	 * @return int|false Number of rows deleted or false on failure
	 * @throws Exception
	 */
	public function delete() {
		$this->assertScoped( 'delete' );

		$sql    = $this->bind( $this->build_query( 'delete' ) );
		$result = $this->db->query( $sql );

		$this->check_error();

		return $result;
	}


	/**
	 * Build SQL query string.
	 *
	 * @param string $type
	 * @return string
	 */
	public function build_query( string $type = 'select' ): string {
		if ( empty( $this->table ) ) {
			throw new Exception( __( 'Table name is required', 'solo-booking' ) );
		}

		$this->bindings = array();

		switch ( $type ) {
			case 'select':
				$this->query = 'SELECT ' . implode( ', ', $this->select_clauses ) . ' FROM ' . $this->table;

				if ( ! empty( $this->join_clauses ) ) {
					$this->query .= ' ' . implode( ' ', $this->join_clauses );
				}
				break;
			case 'update':
				$this->query = 'UPDATE ' . $this->table . ' SET ';
				foreach ( $this->set_clauses as $key => $value ) {
					$this->assertIdentifier( (string) $key );
					$this->query .= '`' . $key . '` = ' . $this->get_placeholder_by_value( $value ) . ', ';
					$this->add_binding( $value );
				}
				$this->query = rtrim( $this->query, ', ' );
				break;
			case 'delete':
				$this->query = 'DELETE FROM ' . $this->table;
				break;
			default:
				break;
		}

		$and = array();
		foreach ( $this->where_clauses as $where ) {
			$and[] = $this->compile_condition( $where );
		}

		foreach ( $this->where_between_clauses as $where ) {
			$and[] = implode( ' ', array( '(', $where[0], 'BETWEEN', $this->get_placeholder_by_value( $where[1] ), 'AND', $this->get_placeholder_by_value( $where[2] ), ')' ) );
			$this->add_binding( $where[1] );
			$this->add_binding( $where[2] );
		}

		$or = array();
		foreach ( $this->or_where_clauses as $or_where ) {
			$or[] = '(' . $this->compile_condition( $or_where ) . ')';
		}

		if ( ! empty( $or ) && ! empty( $and ) ) {
			array_unshift( $or, '(' . implode( ' AND ', $and ) . ')' );
			$this->query .= ' WHERE ' . implode( ' OR ', $or );
		} elseif ( ! empty( $or ) ) {
			$this->query .= ' WHERE ' . implode( ' OR ', $or );
		} elseif ( ! empty( $and ) ) {
			$this->query .= ' WHERE ' . implode( ' AND ', $and );
		}

		if ( ! empty( $this->group_by_clauses ) ) {
			$this->query .= ' GROUP BY ' . implode( ', ', $this->group_by_clauses );
		}

		if ( ! empty( $this->having_clauses ) || ! empty( $this->or_having_clauses ) ) {
			$this->query .= ' HAVING';
		}

		if ( ! empty( $this->having_clauses ) ) {
			$having_clauses = array();
			foreach ( $this->having_clauses as $having ) {
				$having_clauses[] = $this->compile_condition( $having );
			}

			$this->query .= ' ' . implode( ' AND ', $having_clauses );
		}

		if ( ! empty( $this->or_having_clauses ) ) {
			$or_having_clauses = array();
			foreach ( $this->or_having_clauses as $or_having ) {
				$or_having_clauses[] = $this->compile_condition( $or_having );
			}

			$this->query .= ' OR ' . implode( ' OR ', $or_having_clauses );
		}

		if ( ! empty( $this->order_by_clauses ) ) {
			$order_by_clause = array();

			foreach ( $this->order_by_clauses as $orderBy ) {
				$order_by_clause[] = implode( ' ', $orderBy );
			}

			$this->query .= ' ORDER BY ' . implode( ', ', $order_by_clause );
		}

		if ( isset( $this->limit ) ) {
			$this->query .= ' LIMIT ' . $this->get_placeholder_by_value( $this->limit );
			$this->add_binding( $this->limit );
		}

		if ( isset( $this->offset ) ) {
			$this->query .= ' OFFSET ' . $this->get_placeholder_by_value( $this->offset );
			$this->add_binding( $this->offset );
		}

		$this->query .= ';';

		return $this->query;
	}

	/**
	 * Compile one [column, operator, value] condition and register its bindings.
	 *
	 * @param array $condition
	 * @return string
	 * @throws Exception
	 */
	protected function compile_condition( array $condition ): string {
		[ $column, $operator, $value ] = $condition;

		if ( null === $value ) {
			if ( '=' === $operator ) {
				return $column . ' IS NULL';
			}

			if ( '!=' === $operator || '<>' === $operator ) {
				return $column . ' IS NOT NULL';
			}

			throw new Exception( __( 'NULL can only be compared with =, != or <>.', 'solo-booking' ) );
		}

		if ( 'IN' === $operator || 'NOT IN' === $operator ) {
			if ( ! is_array( $value ) ) {
				throw new Exception( __( 'IN requires an array of values.', 'solo-booking' ) );
			}

			// `IN ()` is invalid SQL; an empty set matches nothing (NOT IN: everything).
			if ( empty( $value ) ) {
				return 'IN' === $operator ? '0 = 1' : '1 = 1';
			}

			$placeholders = array();
			foreach ( $value as $item ) {
				$placeholders[] = $this->get_placeholder_by_value( $item );
				$this->add_binding( $item );
			}

			return $column . ' ' . $operator . ' (' . implode( ',', $placeholders ) . ')';
		}

		if ( 'LIKE' === $operator || 'NOT LIKE' === $operator ) {
			$value = str_replace( '%', '%%', $value );
		}

		$this->add_binding( $value );

		return $column . ' ' . $operator . ' ' . $this->get_placeholder_by_value( $value );
	}

	/**
	 * Identifiers cannot be bound via prepare(), so only plain `column` or
	 * `table.column` names are accepted.
	 *
	 * @throws Exception
	 */
	protected function assertIdentifier( string $identifier ): void {
		if ( ! preg_match( '/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?$/', $identifier ) ) {
			throw new Exception( __( 'Invalid column name.', 'solo-booking' ) );
		}
	}

	/**
	 * @param mixed $operator
	 * @throws Exception
	 */
	protected function normalizeOperator( $operator ): string {
		$normalized = strtoupper( (string) preg_replace( '/\s+/', ' ', trim( (string) $operator ) ) );

		if ( ! in_array( $normalized, self::OPERATORS, true ) ) {
			throw new Exception( __( 'Invalid comparison operator.', 'solo-booking' ) );
		}

		return $normalized;
	}

	/** @throws Exception */
	protected function assertScoped( string $action ): void {
		if ( ! $this->has_where_clause() && ! $this->has_or_where_clause() && ! $this->has_where_between_clause() ) {
			/* translators: %s = "update" or "delete" */
			throw new Exception( sprintf( __( 'Refusing to %s without a WHERE condition.', 'solo-booking' ), $action ) );
		}
	}

	/**
	 * Prepare a query and its bindings using named placeholders.
	 *
	 * @param string $sql
	 * @param array  $bindings
	 * @return string
	 * @throws Exception
	 */
	protected function prepare( string $sql, array $bindings = array() ) {
		$accepted_types = array( 'string', 'integer', 'double', 'boolean' );
		$type_map       = array(
			'string'  => '%s',
			'integer' => '%d',
			'double'  => '%f',
			'boolean' => '%d',
		);

		$binding_map = array();

		foreach ( $bindings as $key => $value ) {
			$type      = gettype( $value );
			$type      = in_array( $type, $accepted_types, true ) ? $type : 'string';
			$specifier = $type_map[ $type ];

			switch ( $type ) {
				case 'boolean':
					$value = (int) $value;
					break;
				case 'integer':
					$value = (int) $value;
					break;
				case 'double':
					$value = (float) $value;
					break;
				case 'string':
				default:
					$value = is_null( $value ) ? null : (string) $value;
			}

			$binding_map[ $key ] = array(
				'specifier' => $specifier,
				'value'     => $value,
			);
		}

		$prepared_bindings = array();

		$sql = preg_replace_callback(
			'/:(\w+)/',
			function ( $matches ) use ( $binding_map, &$prepared_bindings, $sql ) {
				$key = $matches[1];

				if ( ! isset( $binding_map[ $key ] ) ) {
					throw new Exception(
						/* translators: 1: parameter name, 2: SQL query string */
						sprintf( __( "Missing binding for parameter ':%1\$s' in SQL: %2\$s", 'solo-booking' ), $key, $sql )
					);
				}

				$binding = $binding_map[ $key ];

				if ( $binding['value'] === null ) {
					return 'NULL';
				}

				$prepared_bindings[] = $binding['value'];
				return $binding['specifier'];
			},
			$sql
		);

		return $this->db->prepare( $sql, $prepared_bindings );
	}


	/**
	 * Get the placeholder type based on value.
	 *
	 * @param mixed $value
	 * @return string
	 */
	protected function get_placeholder_by_value( $value ): string {
		if ( is_null( $value ) ) {
			return 'NULL';
		} elseif ( is_int( $value ) ) {
			return '%d';
		} elseif ( is_float( $value ) ) {
			return '%f';
		}

		return '%s';
	}

	/**
	 * Adds a value to the bindings array, but only if it's not null.
	 * This is useful for adding values to the bindings array that may or may not exist.
	 *
	 * @param mixed $value
	 * @return void
	 */
	protected function add_binding( $value ) {
		if ( ! is_null( $value ) ) {
			$this->bindings[] = $value;
		}
	}

	/**
	 * Check if WHERE clauses exist.
	 *
	 * @return bool
	 */
	protected function has_where_clause() {
		return is_array( $this->where_clauses ) && count( $this->where_clauses ) > 0;
	}

	/**
	 * Check if WHERE BEETWEN clauses exist.
	 *
	 * @return bool
	 */
	protected function has_where_between_clause() {
		return is_array( $this->where_between_clauses ) && count( $this->where_between_clauses ) > 0;
	}

	/**
	 * Check if OR WHERE clauses exist.
	 *
	 * @return bool
	 */
	protected function has_or_where_clause() {
		return is_array( $this->or_where_clauses ) && count( $this->or_where_clauses ) > 0;
	}

	/**
	 * Check for error
	 *
	 * @return void
	 * @throws Exception
	 */
	protected function check_error() {
		$error = $this->db->last_error;

		if ( ! empty( $error ) ) {
			// Read before __(): translation lookups may run queries that reset last_error.
			/* translators: %s = database error message */
			throw new Exception( sprintf( __( 'Database error: %s', 'solo-booking' ), $error ) );
		}
	}
}
