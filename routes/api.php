<?php

use Techimium\SoloBooking\Controllers\BookingController;
use Techimium\SoloBooking\Controllers\BookingTypeController;
use Techimium\SoloBooking\Controllers\OptionController;
use Techimium\SoloBooking\Controllers\PaymentController;
use Techimium\SoloBooking\Services\Route;

Route::setNamespace('/solo-booking/v1');

Route::resource('booking_types', BookingTypeController::class);

Route::resource('bookings', BookingController::class);
Route::get('bookings/slots', [BookingController::class, 'availability_slots']);
Route::post('bookings/book', [BookingController::class, 'book']);
Route::post('stripe/webhook', [BookingController::class, 'webhook']);

Route::resource('payments', PaymentController::class, null, ['index', 'update', 'destroy']);
Route::resource('options', OptionController::class, null, ['index', 'store', 'show']);