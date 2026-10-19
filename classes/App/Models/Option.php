<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

class Option extends Model {

	protected static $table_name = 'sb_options';

	public static function get( string $name ) {
		$option = self::query()->where( 'name', $name )->first();

		if ( ! $option ) {
			return null;
		}

		return $option->value;
	}
}
