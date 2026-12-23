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
 */
class QueryBuilder {

	use BuildsConditions;
	use QueriesRelations;
	use CompilesSql;
	use AggregatesRows;
	use PaginatesRows;
	use WritesRows;

	private const OPERATORS = [ '=', '!=', '<>', '<', '<=', '>', '>=', 'LIKE', 'NOT LIKE', 'IN', 'NOT IN' ];

	/** @var wpdb */
	protected $db;

	protected string $table;

	/** @var string|null Model class rows are hydrated into. */
	protected $model = null;

	protected array $columns    = [ '*' ];
	protected array $wheres     = [];
	protected array $orWheres   = [];
	protected array $betweens   = [];
	protected array $havings    = [];
	protected array $selectRaw  = [];
	protected array $withCounts = [];
	protected array $orderBys   = [];
	protected array $groupBys   = [];
	protected array $eagerLoad  = [];

	protected ?int $limit  = null;
	protected ?int $offset = null;

	/** @var array Values to bind, in placeholder order, filled by buildQuery(). */
	protected array $bindings = [];

	public function __construct() {
		global $wpdb;
		$this->db = $wpdb;
	}

	public static function query() {
		return new static();
	}

	/** Forward unknown methods to the bound model's `scopeName( $query, ...$args )`. */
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

	/** Build a `%term%` LIKE pattern that matches $term literally. */
	public static function like( string $term ): string {
		global $wpdb;

		return '%' . $wpdb->esc_like( $term ) . '%';
	}

	public function table( string $table, bool $isPrefixed = false ) {
		$this->table = $isPrefixed ? $table : $this->db->prefix . $table;

		return $this;
	}

	public function getTableName() {
		return $this->table;
	}

	/** Hydrate results into $modelClass instances and guard writes with its $fillable. */
	public function model( string $modelClass ) {
		$this->model = $modelClass;

		return $this;
	}

	public function select( array $columns = [ '*' ] ) {
		$this->columns = $columns;

		return $this;
	}

	/** Apply $then when $condition is truthy, else $otherwise. */
	public function when( $condition, callable $then, ?callable $otherwise = null ) {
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
	 */
	public function sortBy( ?string $key, ?string $direction = 'asc', ?array $allowed = null ) {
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

	/** Add a raw aggregate expression to the select list; values go in $bindings (%s / %d). */
	public function selectRaw( string $expression, array $bindings = [] ) {
		$this->selectRaw[] = [ $expression, $bindings ];

		return $this;
	}

	/** @param string|string[] $columns */
	public function groupBy( $columns ) {
		$columns = (array) $columns;
		array_map( [ $this, 'assertIdentifier' ], $columns );
		$this->groupBys = $columns;

		return $this;
	}

	public function orderBy( string $column, string $order = 'DESC' ) {
		if ( ! preg_match( '/^[A-Za-z0-9_.]+$/', $column ) ) {
			throw new Exception( esc_html__( 'Invalid ORDER BY column.', 'solo-booking' ) );
		}

		$this->orderBys[] = [ $column, 'ASC' === strtoupper( $order ) ? 'ASC' : 'DESC' ];

		return $this;
	}

	/**
	 * Append a developer-written ORDER BY expression (never request text); values go in
	 * $bindings (%s / %d). Dropped by count()/paginate() totals, kept by chunk().
	 */
	public function orderByRaw( string $expression, array $bindings = [] ) {
		$this->orderBys[] = [ $expression, '', array_values( $bindings ) ];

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

	/** @return object|null Model instance when bound to a model, else a row object. */
	public function first() {
		$row = $this->fetch( 'get_row', $this->toSql() );

		return $row ? $this->hydrate( [ $row ] )[0] : null;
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
		return $this->hydrate( (array) $this->fetch( 'get_results', $this->toSql() ) );
	}

	public function all() {
		return $this->get();
	}

	protected function checkError() {
		$error = $this->db->last_error;

		if ( ! empty( $error ) ) {
			// Read before __(): translation lookups may run queries that reset last_error.
			/* translators: %s = database error message */
			throw new Exception( esc_html( sprintf( __( 'Database error: %s', 'solo-booking' ), $error ) ) );
		}
	}

	/** @return mixed */
	private function fetch( string $method, string $sql ) {
		$result = $this->db->$method( $sql );

		$this->checkError();

		return $result;
	}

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
