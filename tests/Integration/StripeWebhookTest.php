<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\App\Services\Payment\StripeWebhookHandler;
use function Techimium\SoloBooking\app;

class StripeWebhookTest extends IntegrationTestCase {

	private const SECRET = 'whsec_test';

	public function set_up() {
		parent::set_up();

		$this->setOption( 'stripe_webhook_secret', self::SECRET );
		$this->setOption( 'currency', 'USD' );
	}

	private function pendingStripeBooking( int $payable = 2000, string $status = BookingStatus::PENDING ): object {
		$date    = $this->futureDate();
		$booking = $this->storeBooking(
			[
				'booking_type_id' => $this->createBookingType()->id,
				'name'            => 'Jane',
				'phone'           => '1',
				'email'           => 'j@example.com',
				'amount'          => 5000,
				'start_local'     => "$date 10:00:00",
				'end_local'       => "$date 11:00:00",
				'start_utc'       => "$date 10:00:00",
				'end_utc'         => "$date 11:00:00",
				'business_tz'     => 'UTC',
				'status'          => $status,
			]
		);
		$this->storePayment(
			$booking,
			[
				'amount'         => $payable,
				'method'         => PaymentMethod::STRIPE,
				'transaction_id' => 'pi_123',
				'status'         => PaymentStatus::PENDING,
			]
		);

		return $booking;
	}

	private function send( string $type, array $intent ): void {
		$payload = wp_json_encode(
			[
				'id'     => 'evt_1',
				'object' => 'event',
				'type'   => $type,
				'data'   => [ 'object' => array_merge( [ 'object' => 'payment_intent' ], $intent ) ],
			]
		);
		$time    = time();
		$sig     = "t={$time},v1=" . hash_hmac( 'sha256', "{$time}.{$payload}", self::SECRET );

		app( StripeWebhookHandler::class )->handle( $payload, $sig );
	}

	private function charge( array $overrides = [] ): array {
		return array_merge(
			[
				'object'          => 'charge',
				'payment_intent'  => 'pi_123',
				'amount'          => 2000,
				'amount_refunded' => 2000,
				'refunded'        => true,
			],
			$overrides
		);
	}

	private function sendCharge( array $charge ): void {
		$payload = wp_json_encode(
			[
				'id'     => 'evt_2',
				'object' => 'event',
				'type'   => 'charge.refunded',
				'data'   => [ 'object' => $charge ],
			]
		);
		$time    = time();
		$sig     = "t={$time},v1=" . hash_hmac( 'sha256', "{$time}.{$payload}", self::SECRET );

		app( StripeWebhookHandler::class )->handle( $payload, $sig );
	}

	private function intent( object $booking, array $overrides = [] ): array {
		return array_merge(
			[
				'id'            => 'pi_123',
				'amount'        => 2000,
				'currency'      => 'usd',
				'receipt_email' => 'j@example.com',
				'livemode'      => false,
				'metadata'      => [ 'sb_booking_id' => (string) $booking->id ],
			],
			$overrides
		);
	}

	public function test_matching_intent_approves_the_booking_and_records_money_received(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$fresh   = Booking::query()->find( (int) $booking->id );
		$payment = $fresh->payment;

		$this->assertSame( BookingStatus::APPROVED, $fresh->status );
		$this->assertSame( 2000, (int) $fresh->paid_amount );
		$this->assertSame( PaymentStatus::COMPLETED, $payment->status );
		$this->assertSame( 'pi_123', $payment->transaction_id );
		$this->assertSame( 1, Payment::query()->count() );
	}

	public function test_legacy_order_id_metadata_is_ignored(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking, [ 'metadata' => [ 'order_id' => (string) $booking->id ] ] ) );

		$this->assertSame( BookingStatus::PENDING, Booking::query()->find( (int) $booking->id )->status );
	}

	public function test_an_unexpected_amount_is_recorded_for_a_refund_and_never_approves(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking, [ 'amount' => 1 ] ) );

		$fresh   = Booking::query()->find( (int) $booking->id );
		$payment = $fresh->payment;
		$this->assertSame( BookingStatus::REJECTED, $fresh->status );
		$this->assertSame( 1, $fresh->paid_amount );
		$this->assertSame( PaymentStatus::COMPLETED, $payment->status );
		$this->assertSame( 1, $payment->amount, 'what was really charged' );
	}

	public function test_another_currency_never_approves(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking, [ 'currency' => 'eur' ] ) );

		$fresh = Booking::find( $booking->id );
		$this->assertSame( BookingStatus::REJECTED, $fresh->status );
		$this->assertSame( 'EUR', $fresh->payment->currency, 'what was really charged' );
	}

	public function test_a_payment_started_before_the_currency_changed_still_approves(): void {
		$booking = $this->pendingStripeBooking();
		$this->setOption( 'currency', 'EUR' );

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$fresh = Booking::find( $booking->id );
		$this->assertSame( BookingStatus::APPROVED, $fresh->status );
		$this->assertSame( [ PaymentStatus::COMPLETED, 'USD' ], [ $fresh->payment->status, $fresh->payment->currency ] );
	}

	public function test_a_refund_of_the_deposit_leaves_the_balance_counted(): void {
		$booking = $this->pendingStripeBooking();
		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );
		app( BookingService::class )->recordBalance( $booking->id );

		$this->sendCharge(
			$this->charge(
				[
					'amount_refunded' => 500,
					'refunded'        => false,
				]
			)
		);
		$this->assertSame( 4500, Booking::find( $booking->id )->paid_amount );

		$this->sendCharge( $this->charge() );
		$this->assertSame( 3000, Booking::find( $booking->id )->paid_amount );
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

	public function test_an_intent_that_is_not_the_one_created_for_the_booking_is_ignored(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking, [ 'id' => 'pi_other_site' ] ) );

		$fresh = Booking::query()->find( (int) $booking->id );
		$this->assertSame( BookingStatus::PENDING, $fresh->status );
		$this->assertSame( PaymentStatus::PENDING, $fresh->payment->status );
	}

	public function test_a_full_refund_marks_the_payment_refunded(): void {
		$booking = $this->pendingStripeBooking();
		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$this->sendCharge( $this->charge() );

		$this->assertSame( PaymentStatus::REFUNDED, Booking::find( $booking->id )->payment->status );
	}

	public function test_a_partial_refund_keeps_the_payment_completed_and_records_the_refunded_amount(): void {
		$booking = $this->pendingStripeBooking();
		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$this->sendCharge(
			$this->charge(
				[
					'amount_refunded' => 500,
					'refunded'        => false,
				]
			)
		);

		$payment = Booking::find( $booking->id )->payment;
		$this->assertSame( PaymentStatus::COMPLETED, $payment->status );
		$this->assertSame( 500, $payment->refunded_amount );
		$this->assertSame( [ 'livemode' => false ], $payment->data );

		$this->sendCharge(
			$this->charge(
				[
					'amount_refunded' => 300,
					'refunded'        => false,
				]
			)
		);
		$this->assertSame( 500, Payment::find( $payment->id )->refunded_amount, 'a late, smaller cumulative amount never lowers it' );

		$this->sendCharge( $this->charge() );
		$payment = Payment::find( $payment->id );
		$this->assertSame( PaymentStatus::REFUNDED, $payment->status );
		$this->assertSame( 2000, $payment->refunded_amount );
		$this->assertNotNull( $payment->paid_at, 'a full refund keeps the receipt time' );

		$this->sendCharge(
			$this->charge(
				[
					'amount_refunded' => 500,
					'refunded'        => false,
				]
			)
		);
		$this->assertSame( PaymentStatus::REFUNDED, Payment::find( $payment->id )->status, 'a late partial event does not reopen a full refund' );
	}

	public function test_a_successful_intent_stamps_paid_at(): void {
		$booking = $this->pendingStripeBooking();
		$before  = gmdate( 'Y-m-d H:i:s', time() - 1 );

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$payment = Booking::find( $booking->id )->payment;
		$this->assertSame( PaymentStatus::COMPLETED, $payment->status );
		$this->assertGreaterThanOrEqual( $before, $payment->paid_at );
		$this->assertSame( BookingStatus::APPROVED, Booking::find( (int) $booking->id )->status );
	}

	public function test_a_cancelled_booking_is_not_re_approved_by_a_late_payment(): void {
		$booking = $this->pendingStripeBooking( 2000, BookingStatus::CANCELLED );

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$this->assertSame( BookingStatus::REJECTED, Booking::query()->find( (int) $booking->id )->status );
	}

	public function test_an_expired_booking_whose_slot_is_still_free_is_approved(): void {
		$booking = $this->pendingStripeBooking( 2000, BookingStatus::EXPIRED );

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$this->assertSame( BookingStatus::APPROVED, Booking::query()->find( (int) $booking->id )->status );
	}

	public function test_a_manually_approved_booking_still_records_the_card_payment(): void {
		$booking = $this->pendingStripeBooking( 2000, BookingStatus::APPROVED );

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$fresh   = Booking::query()->find( (int) $booking->id );
		$payment = $fresh->payment;
		$this->assertSame( BookingStatus::APPROVED, $fresh->status );
		$this->assertSame( 2000, (int) $fresh->paid_amount );
		$this->assertSame( PaymentStatus::COMPLETED, $payment->status );
	}

	public function test_a_redelivered_event_sends_the_confirmation_only_once(): void {
		$booking = $this->pendingStripeBooking();
		$this->captureMail();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );
		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$this->assertCount( 1, $this->mailTo( 'j@example.com' ) );
	}

	public function test_a_conflicting_payment_tells_the_owner_to_refund_and_apologises_to_the_customer(): void {
		$this->setOption( 'business_name', 'Sunny Studio' );
		$booking = $this->pendingStripeBooking( 2000, BookingStatus::CANCELLED );
		$this->captureMail();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$owner    = $this->mailTo( get_option( 'admin_email' ) );
		$customer = $this->mailTo( 'j@example.com' );
		$this->assertCount( 1, $owner );
		$this->assertCount( 1, $customer );
		$this->assertStringContainsString( 'refund', strtolower( $owner[0]['message'] ) );
		$this->assertStringContainsString( 'Stripe', $owner[0]['message'] );
		$this->assertStringContainsString( 'j@example.com', $owner[0]['message'] );
		$this->assertStringContainsString( '20.00', $owner[0]['message'] );
		$this->assertStringContainsString( 'refunded', strtolower( $customer[0]['message'] ) );
		$this->assertStringContainsString( home_url(), $customer[0]['message'] );
	}

	public function test_conflict_emails_escape_the_customer_name(): void {
		$booking = $this->pendingStripeBooking( 2000, BookingStatus::CANCELLED );
		Booking::query()->where( 'id', $booking->id )->update( [ 'name' => '<script>x</script>' ] );
		$this->captureMail();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		foreach ( $this->sentMail as $mail ) {
			$this->assertStringNotContainsString( '<script>', $mail['message'] );
		}
	}

	public function test_a_refund_without_a_payment_intent_touches_nothing(): void {
		$cash = $this->storePayment(
			$this->pendingStripeBooking(),
			[
				'amount' => 1000,
				'method' => PaymentMethod::CASH,
				'status' => PaymentStatus::COMPLETED,
			]
		);

		$this->sendCharge( $this->charge( [ 'payment_intent' => null ] ) );

		$this->assertSame( PaymentStatus::COMPLETED, Payment::find( $cash->id )->status );
	}

	public function test_a_partial_refund_does_not_move_revenue_to_the_refund_day(): void {
		$booking = $this->pendingStripeBooking();
		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );
		$paidAt  = gmdate( 'Y-m-d H:i:s', time() - 3 * DAY_IN_SECONDS );
		$payment = Booking::find( $booking->id )->payment;
		$payment->update( [ 'paid_at' => $paidAt ] );

		$this->sendCharge(
			$this->charge(
				[
					'amount_refunded' => 500,
					'refunded'        => false,
				]
			)
		);

		$revenue = app( \Techimium\SoloBooking\App\Services\Dashboard\DashboardService::class )->statistics( 'last_7_days', null, null )['days'];
		$revenue = array_column( $revenue, 'received' );
		$this->assertSame( 1500, $revenue[3] );
		$this->assertSame( 0, $revenue[6] );
	}

	public function test_marking_cash_paid_stamps_the_completion_time_and_keeps_data(): void {
		$booking = $this->pendingStripeBooking();
		$payment = $booking->payment;
		$payment->update(
			[
				'method' => PaymentMethod::CASH,
				'data'   => [ 'note' => 'kept' ],
			]
		);

		app( BookingService::class )->markPaid( $booking->id );

		$payment = Payment::find( $payment->id );
		$this->assertNotEmpty( $payment->paid_at );
		$this->assertSame( [ 'note' => 'kept' ], $payment->data );
	}

	public function test_a_card_payment_after_the_owner_approved_sends_the_customer_a_confirmation(): void {
		$booking = $this->pendingStripeBooking( 2000, BookingStatus::APPROVED );
		$this->captureMail();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$this->assertCount( 1, $this->mailTo( 'j@example.com' ) );
	}

	public function test_the_conflict_emails_cover_cancelled_bookings_too(): void {
		$booking = $this->pendingStripeBooking( 2000, BookingStatus::CANCELLED );
		$this->captureMail();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$this->assertStringContainsString( 'cancelled', $this->mailTo( 'j@example.com' )[0]['message'] );
	}

	public function test_booking_paid_amount_stays_net_of_refunds(): void {
		$booking = $this->pendingStripeBooking();
		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );
		$paid = static fn () => (int) Booking::query()->find( (int) $booking->id )->paid_amount;
		$this->assertSame( 2000, $paid() );

		$this->sendCharge(
			$this->charge(
				[
					'amount_refunded' => 500,
					'refunded'        => false,
				]
			)
		);
		$this->assertSame( 1500, $paid(), 'a partial refund leaves the net amount' );

		$this->sendCharge( $this->charge() );
		$this->assertSame( 0, $paid(), 'a full refund leaves nothing paid' );

		$this->sendCharge(
			$this->charge(
				[
					'amount_refunded' => 500,
					'refunded'        => false,
				]
			)
		);
		$this->assertSame( 0, $paid(), 'a late partial event after a full refund keeps it at 0' );
	}

	private function dispute( array $overrides = [] ): array {
		return $this->charge(
			array_merge(
				[
					'id'     => 'dp_1',
					'object' => 'dispute',
					'amount' => 2000,
					'status' => 'needs_response',
				],
				$overrides
			)
		);
	}

	public function test_a_new_dispute_tells_only_the_owner_and_changes_no_figures(): void {
		$booking = $this->pendingStripeBooking();
		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );
		$this->captureMail();

		$this->send( 'charge.dispute.created', $this->dispute() );

		$owner = $this->mailTo( get_option( 'admin_email' ) );
		$this->assertCount( 1, $owner );
		$this->assertCount( 1, $this->sentMail );
		$this->assertStringContainsString( 'disputed', $owner[0]['subject'] );
		$this->assertStringContainsString( '20.00', $owner[0]['message'] );
		$this->assertSame( 2000, Booking::find( $booking->id )->paid_amount );
	}

	public function test_a_lost_dispute_takes_the_money_back_once(): void {
		$booking = $this->pendingStripeBooking();
		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );
		$this->sendCharge(
			$this->charge(
				[
					'amount_refunded' => 500,
					'refunded'        => false,
				]
			)
		);
		$lost = $this->dispute(
			[
				'amount' => 1000,
				'status' => 'lost',
			]
		);

		$this->send( 'charge.dispute.closed', $lost );
		$this->send( 'charge.dispute.closed', $lost );

		$this->assertSame( 500, Booking::find( $booking->id )->paid_amount );
		$this->assertSame( 1500, Booking::find( $booking->id )->payment->refunded_amount );
	}

	public function test_a_won_dispute_changes_nothing(): void {
		$booking = $this->pendingStripeBooking();
		$this->send( 'payment_intent.succeeded', $this->intent( $booking ) );

		$this->send( 'charge.dispute.closed', $this->dispute( [ 'status' => 'won' ] ) );

		$this->assertSame( 2000, Booking::find( $booking->id )->paid_amount );
		$this->assertSame( PaymentStatus::COMPLETED, Booking::find( $booking->id )->payment->status );
	}

	public function test_the_client_secret_is_not_kept(): void {
		$booking = $this->pendingStripeBooking();

		$this->send( 'payment_intent.succeeded', $this->intent( $booking, [ 'client_secret' => 'pi_123_secret_x' ] ) );

		$this->assertStringNotContainsString( 'secret_x', (string) wp_json_encode( Booking::find( $booking->id )->payment->data ) );
	}

	public function test_an_unsigned_request_is_refused(): void {
		$response = $this->dispatch( 'POST', '/stripe/webhook', [ 'type' => 'payment_intent.succeeded' ], [ 'Stripe-Signature' => 't=1,v1=abc' ] );

		$this->assertSame( 400, $response->get_status() );
	}
}
