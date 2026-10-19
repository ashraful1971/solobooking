<?php

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Controllers\BookingController;
use Techimium\SoloBooking\App\Http\Controllers\BookingTypeController;
use Techimium\SoloBooking\App\Http\Controllers\DashboardController;
use Techimium\SoloBooking\App\Http\Controllers\OptionController;
use Techimium\SoloBooking\App\Http\Controllers\PaymentController;
use Techimium\SoloBooking\App\Http\Controllers\ScheduleExceptionController;
use Techimium\SoloBooking\App\Http\Middlewares\AuthMiddleware;
use Techimium\SoloBooking\App\Http\Middlewares\BookingTypesRateLimitMiddleware;
use Techimium\SoloBooking\App\Http\Middlewares\NonceRateLimitMiddleware;
use Techimium\SoloBooking\App\Http\Middlewares\PublicBookingMiddleware;
use Techimium\SoloBooking\App\Http\Middlewares\SlotsRateLimitMiddleware;
use Techimium\SoloBooking\Core\Route;

Route::set_namespace('/solo-booking/v1');

// Admin routes
Route::get('/dashboard', [DashboardController::class, 'index'])->middleware(AuthMiddleware::class);

Route::resource('booking_types', BookingTypeController::class, AuthMiddleware::class);
Route::resource('bookings', BookingController::class, AuthMiddleware::class);
Route::get('/options', [OptionController::class, 'index'])->middleware(AuthMiddleware::class);
Route::post('/options', [OptionController::class, 'store'])->middleware(AuthMiddleware::class);
Route::get('/options/{id}', [OptionController::class, 'show'])->where('id', '\d+')->middleware(AuthMiddleware::class);

Route::get('/payments', [PaymentController::class, 'index'])->middleware(AuthMiddleware::class);
Route::delete('/payments/{id}', [PaymentController::class, 'destroy'])->where('id', '\d+')->middleware(AuthMiddleware::class);

Route::get('/schedule_exceptions', [ScheduleExceptionController::class, 'index'])->middleware(AuthMiddleware::class);
Route::post('/schedule_exceptions', [ScheduleExceptionController::class, 'store'])->middleware(AuthMiddleware::class);
Route::delete('/schedule_exceptions/{id}', [ScheduleExceptionController::class, 'destroy'])->where('id', '\d+')->middleware(AuthMiddleware::class);

Route::patch('/bookings/{id}/cancel', [BookingController::class, 'cancel'])->where('id', '\d+')->middleware(AuthMiddleware::class);

// Public routes
Route::get('/nonce', [BookingController::class, 'nonce'])->middleware(NonceRateLimitMiddleware::class);
Route::get('/all_booking_types', [BookingTypeController::class, 'all_booking_types'])->middleware(BookingTypesRateLimitMiddleware::class);
Route::get('/bookings/slots', [BookingController::class, 'availability_slots'])->middleware(SlotsRateLimitMiddleware::class);
Route::post('/bookings/book', [BookingController::class, 'book'])->middleware(PublicBookingMiddleware::class);
Route::post('/stripe/webhook', [BookingController::class, 'webhook']);
