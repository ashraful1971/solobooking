<?php

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Contracts\PaymentGateway;
use Techimium\SoloBooking\App\Hooks\Actions\EnqueueScriptsAdmin;
use Techimium\SoloBooking\App\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\App\Hooks\Actions\RegisterAdminMenu;
use Techimium\SoloBooking\App\Hooks\Actions\RegisterBlocks;
use Techimium\SoloBooking\App\Hooks\Actions\RegisterPrivacyHooks;
use Techimium\SoloBooking\App\Hooks\Actions\RegisterRestApi;
use Techimium\SoloBooking\App\Hooks\Actions\SendBookingNotification;
use Techimium\SoloBooking\App\Hooks\Actions\SendBookingReminders;
use Techimium\SoloBooking\App\Hooks\Actions\SendCancellationNotification;
use Techimium\SoloBooking\App\Hooks\Actions\SendDisputeNotification;
use Techimium\SoloBooking\App\Hooks\Actions\SendPaymentConfirmation;
use Techimium\SoloBooking\App\Hooks\Actions\SendPaymentConflictNotification;
use Techimium\SoloBooking\App\Hooks\Actions\SendRescheduleNotification;
use Techimium\SoloBooking\App\Hooks\Activation\ScheduleCronJobs;
use Techimium\SoloBooking\App\Hooks\Activation\SeedDefaultOptions;
use Techimium\SoloBooking\App\Hooks\Deactivation\FlushRewriteRules;
use Techimium\SoloBooking\App\Hooks\Deactivation\UnscheduleCronJobs;
use Techimium\SoloBooking\App\Hooks\Filters\AddAdminBodyClass;
use Techimium\SoloBooking\App\Services\Payment\Stripe;
use Techimium\SoloBooking\App\Shortcodes\BookingForm;
use Techimium\SoloBooking\Core\Foundation\Application;
use Techimium\SoloBooking\Core\View\View;
use Techimium\SoloBooking\Database\Migrations\CreateBookingsTable;
use Techimium\SoloBooking\Database\Migrations\CreateBookingTypesTable;
use Techimium\SoloBooking\Database\Migrations\CreateOptionsTable;
use Techimium\SoloBooking\Database\Migrations\CreatePaymentsTable;
use Techimium\SoloBooking\Database\Migrations\CreateScheduleExceptionsTable;

// Contracts and the class that fulfils each. Everything else is resolved by its type.
Application::getInstance()->bind( PaymentGateway::class, Stripe::class );

Application::getInstance()
	->withActivationActions(
		[
			SeedDefaultOptions::class,
			ScheduleCronJobs::class,
		]
	)
	->withDeactivationActions(
		[
			FlushRewriteRules::class,
			UnscheduleCronJobs::class,
		]
	)
	->withMigrations(
		[
			// In the order they run: a table comes after the tables its foreign keys point at.
			CreateBookingTypesTable::class,
			CreatePaymentsTable::class,
			CreateOptionsTable::class,
			CreateScheduleExceptionsTable::class,
			CreateBookingsTable::class,
		]
	)
	->withHooks(
		[
			RegisterAdminMenu::class,
			RegisterRestApi::class,
			EnqueueScriptsAdmin::class,
			AddAdminBodyClass::class,
			ExpirePendingBookings::class,
			SendBookingNotification::class,
			SendCancellationNotification::class,
			SendRescheduleNotification::class,
			SendBookingReminders::class,
			SendPaymentConfirmation::class,
			SendPaymentConflictNotification::class,
			SendDisputeNotification::class,
			RegisterPrivacyHooks::class,
			RegisterBlocks::class,
		]
	)
	->withShortcodes(
		[
			BookingForm::class,
		]
	);

View::setPluginPath( SOLO_BOOKING_PLUGIN_PATH . 'resources/views' );
View::setThemePath( get_stylesheet_directory() . '/solo-booking' );

require_once SOLO_BOOKING_PLUGIN_PATH . 'routes/api.php';

return Application::getInstance();
