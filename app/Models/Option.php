<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Model;

class Option extends Model {

	protected static $table_name = 'sb_options';

	protected static $fillable = array( 'name', 'value' );

	protected static $casts = array( 'id' => 'int' );

	/** @var array<string,string|null>|null name => value, loaded once per request. */
	private static $loaded = null;

	/** @return string|null */
	public static function get( string $name ) {
		return static::values()[ $name ] ?? null;
	}

	public static function set( string $name, string $value ): void {
		$record = static::query()->where( 'name', $name )->first();

		if ( $record ) {
			static::query()->where( 'id', $record->id )->update( array( 'value' => $value ) );
			return;
		}

		static::query()->create(
			array(
				'name'  => $name,
				'value' => $value,
			)
		);
	}

	public static function notFoundMessage(): string {
		return __( 'Option not found.', 'solo-booking' );
	}

	/** Every write reloads the cached table on next read. */
	public static function written(): void {
		static::$loaded = null;
	}

	/** @return array<string,string|null> */
	private static function values(): array {
		if ( null === static::$loaded ) {
			static::$loaded = array();
			foreach ( static::query()->get() as $option ) {
				static::$loaded[ $option->name ] = $option->value;
			}
		}

		return static::$loaded;
	}
}
