<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use InvalidArgumentException;
use JsonSerializable;
use ReflectionMethod;
use Techimium\SoloBooking\App\Exceptions\ModelNotFoundException;
use Techimium\SoloBooking\Core\QueryBuilder;

/**
 * Active-record base. Rows come back as instances with property access
 * (`$booking->status`), typed through $casts, and serialize to JSON as plain
 * attributes plus any loaded relations.
 */
abstract class Model implements JsonSerializable {

	protected static $table_name;

	/** @var string[] Columns that may be written through create()/update(). */
	protected static $fillable = array();

	/** @var array<string,string> Column => int | bool | json. */
	protected static $casts = array();

	/** Whether created_at / updated_at are written by the model, in UTC, instead of the database's session timezone. */
	protected static $timestamps = false;

	/** @var array<string,string> Sort key a client may request => column. */
	protected static $sortable = array();

	/** @var string[] Columns that never leave the server in JSON. */
	protected static $hidden = array();

	protected $attributes = array();
	protected $relations  = array();

	public function __construct( array $attributes = array() ) {
		foreach ( $attributes as $name => $value ) {
			$this->__set( (string) $name, $value );
		}
	}

	public static function query(): QueryBuilder {
		return QueryBuilder::query()
			->table( static::$table_name )
			->model( static::class );
	}

	/** `Model::scopeName( $query, ... )` is callable as `Model::name( ... )`. */
	public static function __callStatic( string $name, array $arguments ) {
		return static::query()->$name( ...$arguments );
	}

	/** @return array<string,string> */
	public static function sortable(): array {
		return static::$sortable;
	}

	public static function describeRelation( string $name ): ?Relation {
		return ( new static() )->relation( $name );
	}

	public static function tableName(): string {
		global $wpdb;

		return $wpdb->prefix . static::$table_name;
	}

	/** @return static|null */
	public static function find( $id ) {
		return static::query()->find( $id );
	}

	/**
	 * @return static
	 * @throws ModelNotFoundException
	 */
	public static function findOrFail( $id ) {
		return static::query()->findOrFail( $id );
	}

	/** Insert a row from the fillable part of $attributes and return it as stored. */
	public static function create( array $attributes ): self {
		return static::findOrFail( static::query()->create( $attributes ) );
	}

	/** Update this row from the fillable part of $attributes, then refresh it. */
	public function update( array $attributes ): self {
		static::query()->where( 'id', $this->id )->update( $attributes );

		return $this->fill( static::query()->find( $this->id )->attributes );
	}

	public function delete(): void {
		static::query()->where( 'id', $this->id )->delete();
	}

	/** @param object|array $row */
	public static function newFromRow( $row ): self {
		return new static( (array) $row );
	}

	public static function notFoundMessage(): string {
		return __( 'Record not found.', 'solo-booking' );
	}

	/** Hook for subclasses that cache table contents: runs after every successful write. */
	public static function written(): void {}

	/**
	 * Narrow $data to what may be stored: only $fillable columns, JSON-cast arrays
	 * encoded, booleans as 0/1.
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

			if ( 'json' === $cast && is_array( $value ) ) {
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
	 * @param self[]   $models
	 * @param string[] $names
	 */
	public static function loadRelations( array $models, array $names ): void {
		if ( empty( $models ) ) {
			return;
		}

		foreach ( $names as $name ) {
			$relation = $models[0]->relation( $name );

			if ( null === $relation ) {
				throw new InvalidArgumentException( esc_html( sprintf( 'Unknown relation "%s" on %s.', $name, static::class ) ) );
			}

			$belongsTo = Relation::BELONGS_TO === $relation->type;
			$parentKey = $belongsTo ? $relation->foreignKey : $relation->localKey;
			$ownerKey  = $belongsTo ? $relation->localKey : $relation->foreignKey;
			$ids       = array_values( array_unique( array_filter( array_map( static fn ( $model ) => $model->$parentKey, $models ), static fn ( $id ) => null !== $id ) ) );

			$single  = Relation::HAS_MANY !== $relation->type;
			$related = array();
			foreach ( $relation->related::query()->where_in( $ownerKey, $ids )->order_by( 'id', 'ASC' )->get() as $record ) {
				if ( ! $single ) {
					$related[ $record->$ownerKey ][] = $record;
				} elseif ( ! isset( $related[ $record->$ownerKey ] ) ) {
					$related[ $record->$ownerKey ] = $record;
				}
			}

			foreach ( $models as $model ) {
				$model->setRelation( $name, $related[ $model->$parentKey ] ?? ( $single ? null : array() ) );
			}
		}
	}

	protected function belongsTo( string $related, string $foreignKey, string $ownerKey = 'id' ): Relation {
		return new Relation( Relation::BELONGS_TO, $related, $foreignKey, $ownerKey );
	}

	/** The first related row (by id) whose $foreignKey points at this model, or null. */
	protected function hasOne( string $related, string $foreignKey, string $localKey = 'id' ): Relation {
		return new Relation( Relation::HAS_ONE, $related, $foreignKey, $localKey );
	}

	protected function hasMany( string $related, string $foreignKey, string $localKey = 'id' ): Relation {
		return new Relation( Relation::HAS_MANY, $related, $foreignKey, $localKey );
	}

	/** Relations are the protected methods a model declares that return a Relation. */
	private function relation( string $name ): ?Relation {
		if ( ! method_exists( $this, $name ) ) {
			return null;
		}

		$method = new ReflectionMethod( $this, $name );

		return $method->isProtected() && self::class !== $method->class ? $this->$name() : null;
	}

	public function setRelation( string $name, $value ): self {
		$this->relations[ $name ] = $value;

		return $this;
	}

	public function fill( array $attributes ): self {
		foreach ( $attributes as $name => $value ) {
			$this->__set( (string) $name, $value );
		}

		return $this;
	}

	public function __get( string $name ) {
		if ( array_key_exists( $name, $this->attributes ) ) {
			return $this->attributes[ $name ];
		}

		if ( array_key_exists( $name, $this->relations ) ) {
			return $this->relations[ $name ];
		}

		if ( null !== $this->relation( $name ) ) {
			static::loadRelations( array( $this ), array( $name ) );

			return $this->relations[ $name ];
		}

		return null;
	}

	public function __set( string $name, $value ): void {
		$this->attributes[ $name ] = $this->cast( $name, $value );
	}

	public function __isset( string $name ): bool {
		return isset( $this->attributes[ $name ] ) || isset( $this->relations[ $name ] );
	}

	public function toArray(): array {
		$array = array_diff_key( $this->attributes, array_flip( static::$hidden ) );

		foreach ( $this->relations as $name => $value ) {
			$key           = strtolower( (string) preg_replace( '/(?<!^)[A-Z]/', '_$0', $name ) );
			$array[ $key ] = is_array( $value ) ? array_map( static fn ( $model ) => $model->toArray(), $value ) : ( $value ? $value->toArray() : null );
		}

		return $array;
	}

	public function jsonSerialize(): array {
		return $this->toArray();
	}

	/** @return mixed */
	private function cast( string $name, $value ) {
		if ( null === $value ) {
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
