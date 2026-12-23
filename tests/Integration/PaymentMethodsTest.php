<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use function Techimium\SoloBooking\app;

class PaymentMethodsTest extends IntegrationTestCase {

	public function test_cash_booking_is_approved_with_a_pending_payment_and_nothing_received(): void {
		$type   = $this->createBookingType();
		$result = app( BookingService::class )->createFromPublic(
			$this->publicPayload( $type, '10:00:00-11:00:00', array( 'payment_method' => PaymentMethod::CASH ) )
		);

		$booking = Booking::query()->find( $result['booking_id'] );
		$payment = Payment::query()->find( (int) $booking->payment_id );

		$this->assertSame( BookingStatus::APPROVED, $booking->status );
		$this->assertSame( 0, (int) $booking->paid_amount );
		$this->assertSame( PaymentMethod::CASH, $payment->method );
		$this->assertSame( PaymentStatus::PENDING, $payment->status );
		$this->assertSame( 2000, (int) $payment->amount );
	}

	public function test_cash_is_accepted_by_default_when_the_option_is_unset(): void {
		$type = $this->createBookingType();

		$result = app( BookingService::class )->createFromPublic(
			$this->publicPayload( $type, '10:00:00-11:00:00', array( 'payment_method' => PaymentMethod::CASH ) )
		);

		$this->assertGreaterThan( 0, $result['booking_id'] );
	}

	public function test_cash_is_rejected_when_disabled(): void {
		$this->setOption( 'accept_cash', '0' );
		$type = $this->createBookingType();

		$this->expectException( ValidationException::class );

		app( BookingService::class )->createFromPublic(
			$this->publicPayload( $type, '10:00:00-11:00:00', array( 'payment_method' => PaymentMethod::CASH ) )
		);
	}

	public function test_rejected_cash_booking_leaves_no_rows_behind(): void {
		$this->setOption( 'accept_cash', '0' );
		$type = $this->createBookingType();

		try {
			app( BookingService::class )->createFromPublic(
				$this->publicPayload( $type, '10:00:00-11:00:00', array( 'payment_method' => PaymentMethod::CASH ) )
			);
		} catch ( ValidationException $e ) {
			$this->assertSame( 0, Booking::query()->count() );
			return;
		}

		$this->fail( 'Expected a ValidationException.' );
	}

	public function test_stripe_is_rejected_when_not_configured(): void {
		$type = $this->createBookingType();

		$this->expectException( ValidationException::class );

		app( BookingService::class )->createFromPublic(
			$this->publicPayload( $type, '10:00:00-11:00:00', array( 'payment_method' => PaymentMethod::STRIPE ) )
		);
	}

	public function test_stripe_is_rejected_when_only_one_key_is_set(): void {
		$this->setOption( 'stripe_publishable_key', 'pk_test_x' );
		$type = $this->createBookingType();

		$this->expectException( ValidationException::class );

		app( BookingService::class )->createFromPublic(
			$this->publicPayload( $type, '10:00:00-11:00:00', array( 'payment_method' => PaymentMethod::STRIPE ) )
		);
	}

	public function test_form_flags_reflect_the_settings(): void {
		$settings = app( \Techimium\SoloBooking\App\Services\Payment\PaymentSettings::class );

		$this->assertTrue( $settings->acceptsCash() );
		$this->assertFalse( $settings->acceptsCard() );

		$this->setOption( 'accept_cash', '0' );
		$this->setOption( 'stripe_publishable_key', 'pk_test_x' );
		$this->setOption( 'stripe_secret_key', 'sk_test_x' );
		$this->setOption( 'stripe_webhook_secret', 'whsec_x' );

		$this->assertFalse( $settings->acceptsCash() );
		$this->assertTrue( $settings->acceptsCard() );
	}

	public function test_card_is_not_offered_until_the_webhook_secret_is_set(): void {
		$this->setOption( 'stripe_publishable_key', 'pk_test_x' );
		$this->setOption( 'stripe_secret_key', 'sk_test_x' );
		$type = $this->createBookingType();

		$this->assertFalse( app( \Techimium\SoloBooking\App\Services\Payment\PaymentSettings::class )->acceptsCard() );

		$this->expectException( ValidationException::class );

		app( BookingService::class )->createFromPublic(
			$this->publicPayload( $type, '10:00:00-11:00:00', array( 'payment_method' => PaymentMethod::STRIPE ) )
		);
	}
}
