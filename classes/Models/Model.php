<?php

namespace Techimium\SoloBooking\Models;

use Techimium\SoloBooking\Services\QueryBuilder;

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
