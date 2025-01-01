<?php

namespace Techimium\SoloBooking\Models;

use Exception;
use Techimium\SoloBooking\Services\Log;

class Model
{
    protected static $table_name;

    protected static function getTableName($name)
    {
        global $wpdb;

        return $wpdb->prefix . $name;
    }

    public static function findById(int $id)
    {
        global $wpdb;

        $st = $wpdb->prepare("SELECT * FROM %i WHERE `id` = %d", [self::getTableName(static::$table_name), $id]);

        $result = $wpdb->get_row($st);

        self::checkError();

        return $result;
    }
    
    public static function findByColumn(string $column, string $value)
    {
        global $wpdb;

        $st = $wpdb->prepare("SELECT * FROM %i WHERE %i = %s", [self::getTableName(static::$table_name), $column, $value]);

        $result = $wpdb->get_row($st);

        self::checkError();

        return $result;
    }

    public static function all()
    {
        global $wpdb;

        $st = $wpdb->prepare("SELECT * FROM %i", self::getTableName(static::$table_name));

        $result = $wpdb->get_results($st);

        self::checkError();

        return $result;
    }
    
    public static function count(): int
    {
        global $wpdb;

        $st = $wpdb->prepare("SELECT COUNT(id) as count FROM %i", self::getTableName(static::$table_name));

        $result = $wpdb->get_results($st);

        self::checkError();

        return (int) $result[0]?->count ?? 0;
    }
    
    public static function paginate($offset = 0, $limit = 10)
    {
        global $wpdb;

        $st = $wpdb->prepare("SELECT * FROM %i LIMIT %d OFFSET %d ", self::getTableName(static::$table_name), $limit, $offset);

        $result = $wpdb->get_results($st);

        self::checkError();

        return $result;
    }

    public static function create(array $data)
    {
        global $wpdb;

        $wpdb->insert(self::getTableName(static::$table_name), $data);

        self::checkError();

        return $wpdb->insert_id;
    }

    public static function update(int $id, array $data)
    {
        global $wpdb;

        $wpdb->update(self::getTableName(static::$table_name), $data, ['id' => $id]);

        self::checkError();

        return true;
    }

    public static function delete(int $id)
    {
        global $wpdb;

        $wpdb->delete( self::getTableName(static::$table_name), ['id' => $id] );

        self::checkError();

        return true;
    }

    protected static function checkError()
    {
        global $wpdb;

        if($wpdb->last_error){
            Log::error($wpdb->last_error);
            throw new Exception($wpdb->last_error);
        }
    }
}
