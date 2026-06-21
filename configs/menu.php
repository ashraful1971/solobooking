<?php

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Menus\Bookings;
use Techimium\SoloBooking\Menus\BookingTypes;
use Techimium\SoloBooking\Menus\Dashboard;
use Techimium\SoloBooking\Menus\Options;
use Techimium\SoloBooking\Menus\Root;

return [
    Root::class,
    Dashboard::class,
    BookingTypes::class,
    Bookings::class,
    Options::class
];