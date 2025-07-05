<?php

namespace Techimium\SoloBooking\App\Models;

use Techimium\SoloBooking\Core\QueryBuilder;

class Model
{
    protected static $table_name;

    public static function query(): QueryBuilder
    {
        return QueryBuilder::query()
            ->table(static::$table_name);
    }

    protected static function getTableName(string $name): string
    {
        global $wpdb;

        return $wpdb->prefix . $name;
    }
}
