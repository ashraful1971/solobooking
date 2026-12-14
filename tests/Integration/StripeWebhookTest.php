<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\StripeWebhookHandler;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\Enums\PaymentMethod;
use Techimium\SoloBooking\Enums\PaymentStatus;
use function Techimium\SoloBooking\app;

class StripeWebhookTest extends IntegrationTestCase {

	private const SECRET = 'whsec_test';

	public function set_up() {
		parent::set_up();

		$this->setOption( 'stripe_webhook_secret', self::SECRET );
		$this->setOption( 'currency', 'USD' );
	}

	private function pendingStripeBooking( int $payable = 2000 ): object {
		$type      = $this->createBookingType();
		$paymentId = (int) Payment::query()->create(
			array(
				'amount' => $payable,
				'method' => PaymentMethod::STRIPE,
				'status' => PaymentStatus::PENDING,
			)
		);
		$date      = $this->futureDate();
		$id        = (int) Booking::query()->create(
			array(
				'booking_type_id' => (int) $type->id,
				'payment_id'      => $paymentId,
				'name'            => 'Jane',
				'phone'           => '1',
				'email'           => 'j@example.com',
				'amount'          => 5000,
				'paid_amount'     => 0,
				'start_local'     => "$date 10:00:00",
				'end_local'       => "$date 11:00:00",
				'start_utc'       => "$date 10:00:00",
				'end_utc'         => "$date 11:00:00",
				'business_tz'     => 'UTC',
				'status'          => BookingStatus::PENDING,
			)
		);

		return Booking::query()->find( $id );
	}

	private function send( string $type, array $intent ): void {
		$payload = wp_json_encode(
			array(
				'id'     => 'evt_1',
				'object' => 'event',
				'type'   => $type,
				'data'   => array( 'object' => array_merge( array( 'object' => 'payment_intent' ), $intent ) ),
			)
		);
		$time    = time();
		$sig     = "t={$time},v1=" . hash_hmac( 'sha256', "{$time}.{$payload}", self::SECRET );

		app( StripeWebhookHandler::class )->handle( $payload, $sig );
	}

	private function intent( object $booking, array $overrides = array() ): array {
		return array_merge(
			array(
				'id'       => 'pi_123',
				'amount'   => 2000,
				'currency' => 'usd',
				'metadata' => array( 'sb_booking_id' => (string) $booking->id ),
			),
			$overrides
		);
	}

	public function test_matching_intent_approves_the_booking_and_records_money_received(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$fresh   = Booking::query()->find( (int) $booking->id );
		$payment = Payment::query()->find( (int) $fresh->payment_id );

		$this->assertSame( BookingStatus::APPROVED, $fresh->status );
		$this->assertSame( 2000, (int) $fresh->paid_amount );
		$this->assertSame( PaymentStatus::COMPLETED, $payment->status );
		$this->assertSame( 'pi_123', $payment->transaction_id );
		$this->assertSame( 1, Payment::query()->count() );
	}

	public function test_legacy_order_id_metadata_is_ignored(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking, array( 'metadata' => array( 'order_id' => (string) $booking->id ) ) ) );

		$this->assertSame( BookingStatus::PENDING, Booking::query()->find( (int) $booking->id )->status );
	}

	public function test_amount_mismatch_is_ignored(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking, array( 'amount' => 1 ) ) );

		$fresh = Booking::query()->find( (int) $booking->id );
		$this->assertSame( BookingStatus::PENDING, $fresh->status );
		$this->assertSame( 0, (int) $fresh->paid_amount );
		$this->assertSame( PaymentStatus::PENDING, Payment::query()->find( (int) $fresh->payment_id )->status );
	}

	public function test_currency_mismatch_is_ignored(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking, array( 'currency' => 'eur' ) ) );

		$this->assertSame( BookingStatus::PENDING, Booking::query()->find( (int) $booking->id )->status );
	}

	public function test_payment_failure_keeps_the_booking_pending_so_the_customer_can_retry(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.payment_failed', $this->intent( $booking ) );

		$this->assertSame( BookingStatus::PENDING, Booking::query()->find( (int) $booking->id )->status );
	}

	public function test_a_successful_retry_after_a_failure_still_approves(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.payment_failed', $this->intent( $booking ) );
		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$this->assertSame( BookingStatus::APPROVED, Booking::query()->find( (int) $booking->id )->status );
	}

	public function test_approving_via_webhook_invalidates_the_slot_cache(): void {
		$booking = $this->pendingStripeBooking();
		$before  = (int) get_option( 'sb_slots_version', 0 );

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$this->assertGreaterThan( $before, (int) get_option( 'sb_slots_version', 0 ) );
	}
}
