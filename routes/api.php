<?php

use Techimium\SoloBooking\Controllers\BookingController;
use Techimium\SoloBooking\Controllers\BookingTypeController;
use Techimium\SoloBooking\Controllers\DashboardController;
use Techimium\SoloBooking\Controllers\OptionController;
use Techimium\SoloBooking\Controllers\PaymentController;
use Techimium\SoloBooking\Middlewares\AuthMiddleware;
use Techimium\SoloBooking\Services\Route;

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