<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Model;

/**
 * A setting.
 *
 * @since 1.0.0
 */
class Option extends Model {

	/**
	 * Table without the WordPress prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected static string $tableName = 'sb_options';

	/**
	 * Columns that may be written; others are ignored.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	protected static array $fillable = [ 'name', 'value' ];

	/**
	 * Types columns are converted to when read.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected static array $casts = [ 'id' => 'int' ];

	/**
	 * Name => value, loaded once per request.
	 *
	 * @since 1.0.0
	 * @var array<string,string|null>|null
	 */
	private static $loaded = null;

	/**
	 * Get a setting, null when it was never stored.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name One of the OptionName constants.
	 * @return string|null
	 */
	public static function get( string $name ) {
		return static::values()[ $name ] ?? null;
	}

	/**
	 * Store a setting.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name  One of the OptionName constants.
	 * @param string $value Text to store.
	 * @return void
	 */
	public static function set( string $name, string $value ): void {
		$record = static::query()->where( 'name', $name )->first();

		if ( $record ) {
			static::query()->where( 'id', $record->id )->update( [ 'value' => $value ] );
			return;
		}

		static::query()->create(
			[
				'name'  => $name,
				'value' => $value,
			]
		);
	}

	/**
	 * Get the translated message shown when a record does not exist.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public static function notFoundMessage(): string {
		return __( 'Option not found.', 'solo-booking' );
	}

	/**
	 * Every write reloads the cached table on next read.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public static function written(): void {
		static::$loaded = null;
	}

	/**
	 * Get every setting.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string|null>
	 */
	private static function values(): array {
		if ( static::$loaded === null ) {
			static::$loaded = [];
			foreach ( static::query()->get() as $option ) {
				static::$loaded[ $option->name ] = $option->value;
			}
		}

		return static::$loaded;
	}
}
