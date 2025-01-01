<?php

namespace Techimium\SoloBooking\Models;

class Option extends Model
{
    protected static $table_name = 'sb_options';

    public static function get(string $name)
    {
        $option = self::findByColumn('key', $name);

        if(!$option) {
            return null;
        }

        return $option->value;
    }
}
