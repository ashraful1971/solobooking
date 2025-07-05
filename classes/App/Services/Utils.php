<?php

namespace Techimium\SoloBooking\App\Services;

class Utils
{
    public static function isDevMode()
    {
        return defined('SOLO_BOOKING_DEV_MODE') && SOLO_BOOKING_DEV_MODE;
    }
}
