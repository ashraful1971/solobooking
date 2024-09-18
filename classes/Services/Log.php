<?php

namespace Techimium\SoloBooking\Services;

class Log
{
    public static function error($msg)
    {
        if(is_array($msg)){
            $msg = implode('', $msg);
        }
        $appendAble = fopen(SOLO_BOOKING_PLUGIN_PATH.'/error.log', 'a');
        $datetime = date("Y/m/d h:i:sa");
        fwrite($appendAble, "[$datetime] Error: $msg".PHP_EOL);
        fclose($appendAble);
    }
    
    public static function debug($msg)
    {
        if(is_array($msg)){
            $msg = implode('', $msg);
        }
        $appendAble = fopen(SOLO_BOOKING_PLUGIN_PATH.'/error.log', 'a');
        $datetime = date("Y/m/d h:i:sa");
        fwrite($appendAble, "[$datetime] Debug: $msg".PHP_EOL);
        fclose($appendAble);
    }
}
