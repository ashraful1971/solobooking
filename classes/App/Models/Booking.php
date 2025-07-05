<?php

namespace Techimium\SoloBooking\App\Models;

use DateTimeImmutable;
use Techimium\SoloBooking\Enums\BookingStatus;

class Booking extends Model
{
    protected static $table_name = 'sb_bookings';

    public static function isBooked(DateTimeImmutable $start, DateTimeImmutable $end)
    {
        global $wpdb;

        $st = $wpdb->prepare("SELECT COUNT(*) AS booked_count FROM %i
            WHERE (status = %s OR status = %s) AND date = %s
              AND (
                    (%s BETWEEN start_time AND end_time AND %s != end_time) 
                        OR 
                   ( %s BETWEEN start_time AND end_time AND %s != start_time )
                        OR 
                    start_time <= %s AND end_time >= %s
                )", [
            static::getTableName(static::$table_name),
            BookingStatus::APPROVED->value,
            BookingStatus::PENDING->value,
            $start->format('Y-m-d'),
            $start->format('H:i:s'),
            $start->format('H:i:s'),
            $end->format('H:i:s'),
            $end->format('H:i:s'),
            $start->format('H:i:s'),
            $end->format('H:i:s')
        ]);

        $result = $wpdb->get_row($st);

        return $result->booked_count > 0;
    }
}
