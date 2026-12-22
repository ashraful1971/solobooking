<?php

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Controllers\BookingController;
use Techimium\SoloBooking\App\Http\Controllers\BookingTypeController;
use Techimium\SoloBooking\App\Http\Controllers\ClientController;
use Techimium\SoloBooking\App\Http\Controllers\DashboardController;
use Techimium\SoloBooking\App\Http\Controllers\HoursPreviewController;
use Techimium\SoloBooking\App\Http\Controllers\ManageController;
use Techimium\SoloBooking\App\Http\Controllers\OptionController;
use Techimium\SoloBooking\App\Http\Controllers\PaymentController;
use Techimium\SoloBooking\App\Http\Controllers\PreferenceController;
use Techimium\SoloBooking\App\Http\Controllers\ScheduleExceptionController;
use Techimium\SoloBooking\App\Http\Controllers\SetupController;
use Techimium\SoloBooking\App\Http\Controllers\StripeController;
use Techimium\SoloBooking\App\Http\Middlewares\AuthMiddleware;
use Techimium\SoloBooking\App\Http\Middlewares\BookingTypesRateLimitMiddleware;
use Techimium\SoloBooking\App\Http\Middlewares\ManageCancelMiddleware;
use Techimium\SoloBooking\App\Http\Middlewares\ManageRateLimitMiddleware;
use Techimium\SoloBooking\App\Http\Middlewares\NonceRateLimitMiddleware;
use Techimium\SoloBooking\App\Http\Middlewares\PublicBookingMiddleware;
use Techimium\SoloBooking\App\Http\Middlewares\SlotsRateLimitMiddleware;
use Techimium\SoloBooking\App\Http\Middlewares\StripeCheckThrottleMiddleware;
use Techimium\SoloBooking\Core\Route;

Route::set_namespace('solo-booking/v1');

// Admin routes
Route::group(
	array( 'middleware' => AuthMiddleware::class ),
	function () {
		Route::get('/dashboard', [DashboardController::class, 'index']);
		Route::get('/dashboard/calendar', [DashboardController::class, 'calendar']);
		Route::get('/dashboard/day', [DashboardController::class, 'day']);
		Route::get('/dashboard/statistics', [DashboardController::class, 'statistics']);

		Route::resource('booking_types', BookingTypeController::class);
		Route::get('/bookings/export', [BookingController::class, 'export']);
		Route::get('/bookings/schedule', [BookingController::class, 'schedule']);
		Route::resource('bookings', BookingController::class);
		Route::post('/bookings/{id}/mark_paid', [BookingController::class, 'mark_paid'])->where('id', '\d+');
		Route::get('/admin/slots/next', [BookingController::class, 'next_slot']);
		Route::get('/admin/slots', [BookingController::class, 'admin_slots']);
		Route::get('/setup', [SetupController::class, 'show']);
		Route::post('/setup/booking_page', [SetupController::class, 'bookingPage']);
		Route::patch('/bookings/{id}/cancel', [BookingController::class, 'cancel'])->where('id', '\d+');

		Route::get('/clients', [ClientController::class, 'index']);
		Route::get('/clients/export', [ClientController::class, 'export']);
		Route::get('/clients/profile', [ClientController::class, 'profile']);

		Route::get('/options', [OptionController::class, 'index']);
		Route::post('/options', [OptionController::class, 'store']);
		Route::get('/options/{id}', [OptionController::class, 'show'])->where('id', '\d+');

		Route::post('/stripe/check', [StripeController::class, 'check'])->middleware(StripeCheckThrottleMiddleware::class);
		Route::delete('/stripe/connection', [StripeController::class, 'disconnect']);

		// Payments are an audit trail: read-only.
		Route::get('/payments/summary', [PaymentController::class, 'summary']);
		Route::get('/payments/export', [PaymentController::class, 'export']);
		Route::get('/payments', [PaymentController::class, 'index']);

		Route::get('/schedule_exceptions', [ScheduleExceptionController::class, 'index']);
		Route::post('/schedule_exceptions', [ScheduleExceptionController::class, 'store']);
		Route::delete('/schedule_exceptions/{id}', [ScheduleExceptionController::class, 'destroy'])->where('id', '\d+');
		Route::post('/hours_preview', [HoursPreviewController::class, 'store']);

		Route::post('/preferences', [PreferenceController::class, 'update']);
	}
);

// Public routes
Route::get('/nonce', [BookingController::class, 'nonce'])->middleware(NonceRateLimitMiddleware::class);
Route::get('/all_booking_types', [BookingTypeController::class, 'all_booking_types'])->middleware(BookingTypesRateLimitMiddleware::class);
Route::get('/bookings/slots', [BookingController::class, 'availability_slots'])->middleware(SlotsRateLimitMiddleware::class);
Route::post('/bookings/book', [BookingController::class, 'book'])->middleware(PublicBookingMiddleware::class);
Route::post('/stripe/webhook', [BookingController::class, 'webhook']);
Route::get('/manage/{token}', [ManageController::class, 'show'])->where('token', '[A-Za-z0-9_-]+')->middleware(ManageRateLimitMiddleware::class);
Route::post('/manage/{token}/cancel', [ManageController::class, 'cancel'])->where('token', '[A-Za-z0-9_-]+')->middleware(ManageCancelMiddleware::class);
