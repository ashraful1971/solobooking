<?php

use Techimium\SoloBooking\App\Http\Controllers\BookingController;
use Techimium\SoloBooking\App\Http\Controllers\BookingTypeController;
use Techimium\SoloBooking\App\Http\Controllers\DashboardController;
use Techimium\SoloBooking\App\Http\Controllers\OptionController;
use Techimium\SoloBooking\App\Http\Controllers\PaymentController;
use Techimium\SoloBooking\App\Http\Middlewares\AuthMiddleware;
use Techimium\SoloBooking\Core\Route;

Route::set_namespace('/solo-booking/v1');

Route::get('dashboard', [DashboardController::class, 'index']);

Route::get('all_booking_types', [BookingTypeController::class, 'all_booking_types']);
Route::resource('booking_types', BookingTypeController::class, AuthMiddleware::class);
Route::get('bookings/slots', [BookingController::class, 'availability_slots']);

Route::resource('bookings', BookingController::class, AuthMiddleware::class);
Route::get('bookings/slots', [BookingController::class, 'availability_slots']);
Route::post('bookings/book', [BookingController::class, 'book']);
Route::post('stripe/webhook', [BookingController::class, 'webhook']);

Route::resource('payments', PaymentController::class, AuthMiddleware::class, ['index', 'update', 'destroy']);
Route::resource('options', OptionController::class, AuthMiddleware::class, ['index', 'store', 'show']);