<?php

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Admin\Menus\Bookings;
use Techimium\SoloBooking\App\Admin\Menus\BookingTypes;
use Techimium\SoloBooking\App\Admin\Menus\Clients;
use Techimium\SoloBooking\App\Admin\Menus\Dashboard;
use Techimium\SoloBooking\App\Admin\Menus\Options;
use Techimium\SoloBooking\App\Admin\Menus\Payments;
use Techimium\SoloBooking\App\Admin\Menus\Root;

return [
	Root::class,
	Dashboard::class,
	BookingTypes::class,
	Bookings::class,
	Clients::class,
	Payments::class,
	Options::class,
];
