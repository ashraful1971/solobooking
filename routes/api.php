<?php

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Controllers\BookingController;
use Techimium\SoloBooking\App\Http\Controllers\BookingExportController;
use Techimium\SoloBooking\App\Http\Controllers\BookingScheduleController;
use Techimium\SoloBooking\App\Http\Controllers\BookingTypeController;
use Techimium\SoloBooking\App\Http\Controllers\ClientController;
use Techimium\SoloBooking\App\Http\Controllers\DashboardController;
use Techimium\SoloBooking\App\Http\Controllers\HoursPreviewController;
use Techimium\SoloBooking\App\Http\Controllers\ManageController;
use Techimium\SoloBooking\App\Http\Controllers\ManagePaymentController;
use Techimium\SoloBooking\App\Http\Controllers\OptionController;
use Techimium\SoloBooking\App\Http\Controllers\PaymentController;
use Techimium\SoloBooking\App\Http\Controllers\PreferenceController;
use Techimium\SoloBooking\App\Http\Controllers\PublicBookingController;
use Techimium\SoloBooking\App\Http\Controllers\ScheduleExceptionController;
use Techimium\SoloBooking\App\Http\Controllers\SetupController;
use Techimium\SoloBooking\App\Http\Controllers\SlotController;
use Techimium\SoloBooking\App\Http\Controllers\StripeController;
use Techimium\SoloBooking\App\Http\Controllers\StripeWebhookController;
use Techimium\SoloBooking\App\Http\Middleware\AuthMiddleware;
use Techimium\SoloBooking\App\Http\Middleware\PublicNonceMiddleware;
use Techimium\SoloBooking\App\Http\Middleware\RateLimitMiddleware;
use Techimium\SoloBooking\App\Http\Middleware\StripeCheckThrottleMiddleware;
use Techimium\SoloBooking\Core\Routing\Route;

Route::setNamespace( 'solo-booking/v1' );

// Admin routes
Route::group(
	[ 'middleware' => AuthMiddleware::class ],
	function () {
		Route::get( '/dashboard', [ DashboardController::class, 'index' ] );
		Route::get( '/dashboard/calendar', [ DashboardController::class, 'calendar' ] );
		Route::get( '/dashboard/day', [ DashboardController::class, 'day' ] );
		Route::get( '/dashboard/statistics', [ DashboardController::class, 'statistics' ] );

		Route::resource( 'booking_types', BookingTypeController::class );
		Route::get( '/bookings/export', [ BookingExportController::class, 'show' ] );
		Route::get( '/bookings/schedule', [ BookingScheduleController::class, 'show' ] );
		Route::resource( 'bookings', BookingController::class );
		Route::post( '/bookings/{id}/mark_paid', [ BookingController::class, 'markPaid' ] )->where( 'id', '\d+' );
		Route::post( '/bookings/{id}/balance', [ BookingController::class, 'recordBalance' ] )->where( 'id', '\d+' );
		Route::get( '/admin/slots/next', [ SlotController::class, 'next' ] );
		Route::get( '/admin/slots', [ SlotController::class, 'admin' ] );
		Route::get( '/setup', [ SetupController::class, 'show' ] );
		Route::post( '/setup/booking_page', [ SetupController::class, 'bookingPage' ] );
		Route::patch( '/bookings/{id}/cancel', [ BookingController::class, 'cancel' ] )->where( 'id', '\d+' );

		Route::get( '/clients', [ ClientController::class, 'index' ] );
		Route::get( '/clients/export', [ ClientController::class, 'export' ] );
		Route::get( '/clients/profile', [ ClientController::class, 'profile' ] );

		Route::get( '/options', [ OptionController::class, 'index' ] );
		Route::post( '/options', [ OptionController::class, 'store' ] );
		Route::get( '/options/{id}', [ OptionController::class, 'show' ] )->where( 'id', '\d+' );

		Route::post( '/stripe/check', [ StripeController::class, 'check' ] )->middleware( StripeCheckThrottleMiddleware::class );
		Route::delete( '/stripe/connection', [ StripeController::class, 'disconnect' ] );

		// Payments are an audit trail: read-only.
		Route::get( '/payments/summary', [ PaymentController::class, 'summary' ] );
		Route::get( '/payments/export', [ PaymentController::class, 'export' ] );
		Route::get( '/payments', [ PaymentController::class, 'index' ] );

		Route::get( '/schedule_exceptions', [ ScheduleExceptionController::class, 'index' ] );
		Route::post( '/schedule_exceptions', [ ScheduleExceptionController::class, 'store' ] );
		Route::delete( '/schedule_exceptions/{id}', [ ScheduleExceptionController::class, 'destroy' ] )->where( 'id', '\d+' );
		Route::post( '/hours_preview', [ HoursPreviewController::class, 'store' ] );

		Route::post( '/preferences', [ PreferenceController::class, 'update' ] );
	}
);

// Public routes. Rate limits are requests per minute and visitor, counted per bucket.
Route::get( '/nonce', [ PublicBookingController::class, 'nonce' ] )->middleware( RateLimitMiddleware::class . ':nonce,60' );
Route::get( '/all_booking_types', [ BookingTypeController::class, 'offered' ] )->middleware( RateLimitMiddleware::class . ':types,60' );
Route::get( '/bookings/slots', [ SlotController::class, 'index' ] )->middleware( RateLimitMiddleware::class . ':slots,60' );
Route::post( '/bookings/book', [ PublicBookingController::class, 'store' ] )->middleware( [ PublicNonceMiddleware::class, RateLimitMiddleware::class . ':book,5' ] );
Route::post( '/stripe/webhook', [ StripeWebhookController::class, 'store' ] );
Route::get( '/manage/{token}', [ ManageController::class, 'show' ] )->where( 'token', '[A-Za-z0-9_-]+' )->middleware( RateLimitMiddleware::class . ':manage,60' );
Route::post( '/manage/{token}/cancel', [ ManageController::class, 'cancel' ] )->where( 'token', '[A-Za-z0-9_-]+' )->middleware( [ PublicNonceMiddleware::class, RateLimitMiddleware::class . ':cancel,10' ] );
Route::post( '/manage/{token}/payment', [ ManagePaymentController::class, 'store' ] )->where( 'token', '[A-Za-z0-9_-]+' )->middleware( [ PublicNonceMiddleware::class, RateLimitMiddleware::class . ':payment,30' ] );
Route::delete( '/manage/{token}/payment', [ ManagePaymentController::class, 'destroy' ] )->where( 'token', '[A-Za-z0-9_-]+' )->middleware( [ PublicNonceMiddleware::class, RateLimitMiddleware::class . ':abandon,10' ] );
