<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database;

defined( 'ABSPATH' ) || exit;

use InvalidArgumentException;
use JsonSerializable;
use ReflectionMethod;
use Techimium\SoloBooking\Core\Exceptions\ModelNotFoundException;

/**
 * Active-record base. Rows come back as instances with property access
 * (`$booking->status`), typed through $casts, and serialize to JSON as plain
 * attributes plus any loaded relations.
 *
 * @since 1.0.0
 */
abstract class Model implements JsonSerializable {

	/**
	 * Table without the WordPress prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected static string $tableName;

	/**
	 * Columns that may be written; others are ignored.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	protected static array $fillable = [];

	/**
	 * Types columns are converted to when read.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected static array $casts = [];

	/**
	 * Whether created_at / updated_at are written by the model, in UTC, instead of the database's session timezone.
	 *
	 * @since 1.0.0
	 * @var bool
	 */
	protected static bool $timestamps = false;

	/**
	 * Sort keys the API accepts => the columns they sort by.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected static array $sortable = [];

	/**
	 * Columns left out of toArray().
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	protected static array $hidden = [];

	/**
	 * Column => value.
	 *
	 * @since 1.0.0
	 * @var mixed
	 */
	protected $attributes = [];

	/**
	 * Relation => loaded model or models.
	 *
	 * @since 1.0.0
	 * @var mixed
	 */
	protected $relations = [];

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param array $attributes Values by column.
	 */
	public function __construct( array $attributes = [] ) {
		foreach ( $attributes as $name => $value ) {
			$this->__set( (string) $name, $value );
		}
	}

	/**
	 * Start a query on this model's table.
	 *
	 * @since 1.0.0
	 *
	 * @return QueryBuilder
	 */
	public static function query(): QueryBuilder {
		return QueryBuilder::query()
			->table( static::$tableName )
			->model( static::class );
	}

	/**
	 * `Model::scopeName( $query, ... )` is callable as `Model::name( ... )`.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name      Name of a scope without "scope", or of a query method.
	 * @param array  $arguments Arguments of the call.
	 * @return mixed
	 */
	public static function __callStatic( string $name, array $arguments ) {
		return static::query()->$name( ...$arguments );
	}

	/**
	 * Get the sort keys.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string>
	 */
	public static function sortable(): array {
		return static::$sortable;
	}

	/**
	 * Get a relation's definition, null when there is none.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Name of the relation method.
	 * @return Relation|null
	 */
	public static function describeRelation( string $name ): ?Relation {
		return ( new static() )->relation( $name );
	}

	/**
	 * Get the table's name with the WordPress prefix.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public static function tableName(): string {
		global $wpdb;

		return $wpdb->prefix . static::$tableName;
	}

	/**
	 * Find a record by id, null when there is none.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $id Id of the record.
	 * @return static|null
	 */
	public static function find( $id ) {
		return static::query()->find( $id );
	}

	/**
	 * Find a record by id.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $id Id of the record.
	 * @return static
	 * @throws ModelNotFoundException
	 */
	public static function findOrFail( $id ) {
		return static::query()->findOrFail( $id );
	}

	/**
	 * Insert a row from the fillable part of $attributes and return it as stored.
	 *
	 * @since 1.0.0
	 *
	 * @param array $attributes Values by column.
	 * @return self
	 */
	public static function create( array $attributes ): self {
		return static::findOrFail( static::query()->create( $attributes ) );
	}

	/**
	 * Update this row from the fillable part of $attributes, then refresh it.
	 *
	 * @since 1.0.0
	 *
	 * @param array $attributes Values by column.
	 * @return self
	 */
	public function update( array $attributes ): self {
		static::query()->where( 'id', $this->id )->update( $attributes );

		return $this->fill( static::query()->find( $this->id )->attributes );
	}

	/**
	 * Delete this record.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function delete(): void {
		static::query()->where( 'id', $this->id )->delete();
	}

	/**
	 * Create a model from a database row.
	 *
	 * @since 1.0.0
	 *
	 * @param object|array $row Raw row.
	 * @return self
	 */
	public static function newFromRow( $row ): self {
		return new static( (array) $row );
	}

	/**
	 * Get the translated message shown when a record does not exist.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public static function notFoundMessage(): string {
		return __( 'Record not found.', 'solo-booking' );
	}

	/**
	 * Hook for subclasses that cache table contents: runs after every successful write.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public static function written(): void {}

	/**
	 * Narrow $data to what may be stored: only $fillable columns, JSON-cast arrays
	 * encoded, booleans as 0/1.
	 *
	 * @since 1.0.0
	 *
	 * @param array $data     Values by column.
	 * @param bool  $creating Whether a new row is written.
	 * @return array
	 */
	public static function forStorage( array $data, bool $creating = false ): array {
		$data = array_intersect_key( $data, array_flip( static::$fillable ) );

		if ( static::$timestamps && ! empty( $data ) ) {
			$now                = gmdate( 'Y-m-d H:i:s' );
			$data['updated_at'] = $now;
			if ( $creating ) {
				$data['created_at'] = $now;
			}
		}

		foreach ( $data as $name => $value ) {
			$cast = static::$casts[ $name ] ?? null;

			if ( $cast === 'json' && is_array( $value ) ) {
				$data[ $name ] = wp_json_encode( $value );
			} elseif ( is_bool( $value ) ) {
				$data[ $name ] = (int) $value;
			}
		}

		return $data;
	}

	/**
	 * Load $names (relation methods) onto every model in $models with one query each.
	 *
	 * @since 1.0.0
	 *
	 * @param self[]   $models Models to load for.
	 * @param string[] $names  Names of relation methods.
	 * @return void
	 */
	public static function loadRelations( array $models, array $names ): void {
		if ( empty( $models ) ) {
			return;
		}

		foreach ( $names as $name ) {
			$relation = $models[0]->relation( $name );

			if ( $relation === null ) {
				throw new InvalidArgumentException( esc_html( sprintf( 'Unknown relation "%s" on %s.', $name, static::class ) ) );
			}

			$belongsTo = $relation->type === Relation::BELONGS_TO;
			$parentKey = $belongsTo ? $relation->foreignKey : $relation->localKey;
			$ownerKey  = $belongsTo ? $relation->localKey : $relation->foreignKey;
			$ids       = array_values( array_unique( array_filter( array_map( static fn ( $model ) => $model->$parentKey, $models ), static fn ( $id ) => $id !== null ) ) );

			$single  = $relation->type !== Relation::HAS_MANY;
			$related = [];
			foreach ( $relation->related::query()->whereIn( $ownerKey, $ids )->orderBy( 'id', 'ASC' )->get() as $record ) {
				if ( ! $single ) {
					$related[ $record->$ownerKey ][] = $record;
				} elseif ( ! isset( $related[ $record->$ownerKey ] ) ) {
					$related[ $record->$ownerKey ] = $record;
				}
			}

			foreach ( $models as $model ) {
				$model->setRelation( $name, $related[ $model->$parentKey ] ?? ( $single ? null : [] ) );
			}
		}
	}

	/**
	 * Define a relation to the row this one points at.
	 *
	 * @since 1.0.0
	 *
	 * @param string $related    Model class on the other side.
	 * @param string $foreignKey Column that points at the other table.
	 * @param string $ownerKey   Column the foreign key refers to.
	 * @return Relation
	 */
	protected function belongsTo( string $related, string $foreignKey, string $ownerKey = 'id' ): Relation {
		return new Relation( Relation::BELONGS_TO, $related, $foreignKey, $ownerKey );
	}

	/**
	 * The first related row (by id) whose $foreignKey points at this model, or null.
	 *
	 * @since 1.0.0
	 *
	 * @param string $related    Model class on the other side.
	 * @param string $foreignKey Column that points at the other table.
	 * @param string $localKey   Column the foreign key refers to.
	 * @return Relation
	 */
	protected function hasOne( string $related, string $foreignKey, string $localKey = 'id' ): Relation {
		return new Relation( Relation::HAS_ONE, $related, $foreignKey, $localKey );
	}

	/**
	 * Define a relation to the rows that point at this one.
	 *
	 * @since 1.0.0
	 *
	 * @param string $related    Model class on the other side.
	 * @param string $foreignKey Column that points at the other table.
	 * @param string $localKey   Column the foreign key refers to.
	 * @return Relation
	 */
	protected function hasMany( string $related, string $foreignKey, string $localKey = 'id' ): Relation {
		return new Relation( Relation::HAS_MANY, $related, $foreignKey, $localKey );
	}

	/**
	 * Relations are the protected methods a model declares that return a Relation.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Name of the relation method.
	 * @return Relation|null
	 */
	private function relation( string $name ): ?Relation {
		if ( ! method_exists( $this, $name ) ) {
			return null;
		}

		$method = new ReflectionMethod( $this, $name );

		return $method->isProtected() && $method->class !== self::class ? $this->$name() : null;
	}

	/**
	 * Store a loaded relation.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name  Name of the relation method.
	 * @param mixed  $value The loaded model or models.
	 * @return self
	 */
	public function setRelation( string $name, $value ): self {
		$this->relations[ $name ] = $value;

		return $this;
	}

	/**
	 * Set several attributes.
	 *
	 * @since 1.0.0
	 *
	 * @param array $attributes Values by column.
	 * @return self
	 */
	public function fill( array $attributes ): self {
		foreach ( $attributes as $name => $value ) {
			$this->__set( (string) $name, $value );
		}

		return $this;
	}

	/**
	 * Get an attribute or relation; a relation is loaded when first used.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Column or relation.
	 * @return mixed
	 */
	public function __get( string $name ) {
		if ( array_key_exists( $name, $this->attributes ) ) {
			return $this->attributes[ $name ];
		}

		if ( array_key_exists( $name, $this->relations ) ) {
			return $this->relations[ $name ];
		}

		if ( $this->relation( $name ) !== null ) {
			static::loadRelations( [ $this ], [ $name ] );

			return $this->relations[ $name ];
		}

		return null;
	}

	/**
	 * Set an attribute.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name  Column.
	 * @param mixed  $value New value.
	 * @return void
	 */
	public function __set( string $name, $value ): void {
		$this->attributes[ $name ] = $this->cast( $name, $value );
	}

	/**
	 * Check whether an attribute or relation has a value.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Column or relation.
	 * @return bool
	 */
	public function __isset( string $name ): bool {
		return isset( $this->attributes[ $name ] ) || isset( $this->relations[ $name ] );
	}

	/**
	 * Get the attributes and loaded relations, without the hidden ones.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function toArray(): array {
		$array = array_diff_key( $this->attributes, array_flip( static::$hidden ) );

		foreach ( $this->relations as $name => $value ) {
			$key           = strtolower( (string) preg_replace( '/(?<!^)[A-Z]/', '_$0', $name ) );
			$array[ $key ] = is_array( $value ) ? array_map( static fn ( $model ) => $model->toArray(), $value ) : ( $value ? $value->toArray() : null );
		}

		return $array;
	}

	/**
	 * Get the data for json_encode().
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function jsonSerialize(): array {
		return $this->toArray();
	}

	/**
	 * Convert a value to its column's type.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name  Column.
	 * @param mixed  $value Value as stored.
	 * @return mixed
	 */
	private function cast( string $name, $value ) {
		if ( $value === null ) {
			return null;
		}

		switch ( static::$casts[ $name ] ?? null ) {
			case 'int':
				return (int) $value;
			case 'bool':
				return (bool) $value;
			case 'json':
				return is_string( $value ) ? json_decode( $value, true ) : $value;
			default:
				return $value;
		}
	}
}
