<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\QueryBuilder;

class Model {

	protected static $table_name;

	public static function query(): QueryBuilder {
		return QueryBuilder::query()
			->table( static::$table_name );
	}

	public static function tableName(): string {
		return static::getTableName( static::$table_name );
	}

	protected static function getTableName( string $name ): string {
		global $wpdb;

		return $wpdb->prefix . $name;
	}
}
