<?php

namespace Techimium\SoloBooking\Models;

use DateTime;
use DateTimeImmutable;

class Booking extends Model
{
    protected static $table_name = 'sb_bookings';

    public static function isBooked(DateTimeImmutable $start, DateTimeImmutable $end)
    {
        global $wpdb;

        $st = $wpdb->prepare("SELECT COUNT(*) AS booked_count FROM %i
            WHERE status = 'approved' AND date = %s
              AND (
                    (%s BETWEEN start_time AND end_time AND %s != end_time) 
                        OR 
                   ( %s BETWEEN start_time AND end_time AND %s != start_time )
                        OR 
                    start_time <= %s AND end_time >= %s
                )", [
            static::getTableName(static::$table_name),
            $start->format('Y-m-d'),
            $start->format('H:i:s'),
            $start->format('H:i:s'),
            $end->format('H:i:s'),
            $end->format('H:i:s'),
            $start->format('H:i:s'),
            $end->format('H:i:s')
        ]);

        $result = $wpdb->get_row($st);

        static::checkError();

        return $result->booked_count > 0;
    }
}
