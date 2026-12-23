<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use WP_Error;
use function Techimium\SoloBooking\app;

/** A card checkout from start to end, when the webhook never arrives. */
class CardCheckoutTest extends IntegrationTestCase {

	private const FIND   = 'GET payment_intents/pi_1';
	private const CANCEL = 'POST payment_intents/pi_1/cancel';

	private BookingType $type;

	/** What Stripe says about the payment. */
	private string $status = 'requires_payment_method';

	private ?WP_Error $outage = null;

	/** Refuse to cancel, as Stripe does when the client pays at that very moment. */
	private bool $refusesCancel = false;

	public function set_up() {
		parent::set_up();

		$this->setOption( 'business_timezone', 'UTC' );
		$this->setOption( 'currency', 'USD' );
		$this->setOption( 'stripe_publishable_key', 'pk_test_x' );
		$this->setOption( 'stripe_secret_key', 'sk_test_x' );
		$this->setOption( 'stripe_webhook_secret', 'whsec_x' );
		$this->captureMail();
		$this->type = $this->createBookingType();
		$this->fakeStripe(
			function ( string $request ) {
				if ( $this->outage ) {
					return $this->outage;
				}
				if ( $request === self::CANCEL && $this->refusesCancel ) {
					return [ [ 'error' => [ 'code' => 'payment_intent_unexpected_state' ] ], 400 ];
				}

				return [
					[
						'id'            => 'pi_1',
						'client_secret' => 'pi_1_secret',
						'status'        => $this->status,
						'amount'        => 2000,
						'currency'      => 'usd',
						'metadata'      => [ 'sb_booking_id' => (string) ( Booking::query()->first()->id ?? 0 ) ],
					],
					200,
				];
			}
		);
	}

	/** @return array{0: Booking, 1: string} The booking and its token. */
	private function checkout( int $minutesAgo = 0 ): array {
		$data = $this->bookPublicly( $this->publicPayload( $this->type, '10:00:00-11:00:00', [ 'payment_method' => PaymentMethod::STRIPE ] ) );
		if ( $minutesAgo ) {
			$this->setTimestamp( 'sb_bookings', $data['booking_id'], 'created_at', gmdate( 'Y-m-d H:i:s', time() - $minutesAgo * 60 ) );
		}
		$this->sentMail = [];

		return [ Booking::findOrFail( $data['booking_id'] ), $data['manage_token'] ];
	}

	private function outage(): WP_Error {
		return new WP_Error( 'http_request_failed', 'timed out' );
	}

	private function sweep(): void {
		( new ExpirePendingBookings() )->handle();
	}

	private function statusOf( Booking $booking ): string {
		return Booking::findOrFail( $booking->id )->status;
	}

	public function test_stripe_gets_a_description_and_the_receipt_address(): void {
		$this->setOption( 'business_name', 'Sunny Studio' );
		[ $booking ] = $this->checkout();
		$body        = $this->stripeCalls[0]['body'];

		$this->assertSame( "Consultation, Sunny Studio (booking {$booking->id})", $body['description'] );
		$this->assertSame( 'jane@example.com', $body['receipt_email'] );
		$this->assertSame( [ 'card' ], $body['payment_method_types'] );
		$this->assertSame( '2000', $body['amount'] );
	}

	public function test_a_refused_payment_frees_the_time_again(): void {
		$this->outage = $this->outage();

		$response = $this->dispatch( 'POST', '/bookings/book', $this->publicPayload( $this->type, '10:00:00-11:00:00', [ 'payment_method' => PaymentMethod::STRIPE ] ), $this->publicNonce() );

		$this->assertSame( 500, $response->get_status() );
		$this->assertSame( BookingStatus::EXPIRED, Booking::query()->first()->status );
	}

	// ── The visitor returns from paying ──────────────────────────────────────

	public function test_a_payment_is_confirmed_without_the_webhook(): void {
		[ $booking, $token ] = $this->checkout();
		$this->status        = 'succeeded';

		$response = $this->dispatch( 'POST', "/manage/{$token}/payment", [], $this->publicNonce() );

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( BookingStatus::APPROVED, $response->get_data()['data']['status'] );
		$this->assertSame( 2000, $response->get_data()['data']['paid_amount'] );
		$this->assertCount( 1, $this->mailTo( 'jane@example.com' ) );

		$calls = count( $this->stripeCalls );
		$this->dispatch( 'POST', "/manage/{$token}/payment", [], $this->publicNonce() );
		$this->assertCount( $calls, $this->stripeCalls, 'a settled payment is not looked up again' );
		$this->assertCount( 1, $this->mailTo( 'jane@example.com' ) );
	}

	public function test_an_unpaid_or_unreachable_payment_leaves_the_booking_pending(): void {
		[ $booking, $token ] = $this->checkout();

		$this->assertSame( BookingStatus::PENDING, $this->dispatch( 'POST', "/manage/{$token}/payment", [], $this->publicNonce() )->get_data()['data']['status'] );

		$this->outage = $this->outage();
		$response     = $this->dispatch( 'POST', "/manage/{$token}/payment", [], $this->publicNonce() );
		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( BookingStatus::PENDING, $this->statusOf( $booking ) );
	}

	public function test_payment_endpoints_need_the_nonce_and_a_valid_token(): void {
		[ , $token ] = $this->checkout();

		foreach ( [ 'POST', 'DELETE' ] as $method ) {
			$this->assertSame( 403, $this->dispatch( $method, "/manage/{$token}/payment" )->get_status() );
			$this->assertSame( 404, $this->dispatch( $method, '/manage/1-' . str_repeat( 'x', 43 ) . '/payment', [], $this->publicNonce() )->get_status() );
		}
	}

	// ── The visitor leaves the checkout ──────────────────────────────────────

	public function test_leaving_the_checkout_cancels_the_payment_and_frees_the_time_quietly(): void {
		[ $booking, $token ] = $this->checkout();

		$response = $this->dispatch( 'DELETE', "/manage/{$token}/payment", [], $this->publicNonce() );

		$this->assertSame( BookingStatus::EXPIRED, $response->get_data()['data']['status'] );
		$this->assertContains( self::CANCEL, $this->stripeLog() );
		$this->assertSame( [], $this->sentMail );

		$this->bookPublicly( $this->publicPayload( $this->type, '10:00:00-11:00:00', [ 'payment_method' => PaymentMethod::CASH ] ) );
	}

	public function test_leaving_never_undoes_a_payment_or_a_confirmed_booking(): void {
		[ $booking, $token ] = $this->checkout();
		$this->status        = 'succeeded';

		$this->assertSame( BookingStatus::APPROVED, $this->dispatch( 'DELETE', "/manage/{$token}/payment", [], $this->publicNonce() )->get_data()['data']['status'] );
		$this->assertSame( BookingStatus::APPROVED, $this->dispatch( 'DELETE', "/manage/{$token}/payment", [], $this->publicNonce() )->get_data()['data']['status'] );
		$this->assertNotContains( self::CANCEL, $this->stripeLog() );
	}

	// ── The checkout runs out of time ────────────────────────────────────────

	public function test_an_abandoned_checkout_is_cancelled_at_stripe_and_expires(): void {
		[ $booking ] = $this->checkout( 31 );

		$this->sweep();

		$this->assertSame( BookingStatus::EXPIRED, $this->statusOf( $booking ) );
		$this->assertContains( self::CANCEL, $this->stripeLog() );
	}

	public function test_a_paid_checkout_is_confirmed_instead_of_expired(): void {
		[ $booking ]  = $this->checkout( 31 );
		$this->status = 'succeeded';

		$this->sweep();

		$this->assertSame( BookingStatus::APPROVED, $this->statusOf( $booking ) );
		$this->assertSame( PaymentStatus::COMPLETED, Booking::findOrFail( $booking->id )->payment->status );
	}

	public function test_an_unanswered_check_keeps_the_hold_and_tries_again_later(): void {
		[ $booking ]  = $this->checkout( 31 );
		$this->outage = $this->outage();
		$this->sweep();
		$this->assertSame( BookingStatus::PENDING, $this->statusOf( $booking ) );

		$this->outage = null;
		$this->status = 'succeeded';
		$this->sweep();
		$this->assertSame( BookingStatus::APPROVED, $this->statusOf( $booking ) );
	}

	public function test_a_payment_made_while_it_is_being_cancelled_is_not_expired(): void {
		[ $booking ]         = $this->checkout( 31 );
		$this->refusesCancel = true;

		$this->sweep();

		$this->assertSame( BookingStatus::PENDING, $this->statusOf( $booking ) );
	}

	public function test_a_long_outage_or_removed_keys_do_not_hold_the_time_forever(): void {
		[ $booking ]  = $this->checkout( 121 );
		$this->outage = $this->outage();
		$this->sweep();
		$this->assertSame( BookingStatus::EXPIRED, $this->statusOf( $booking ) );

		Booking::query()->where( 'id', $booking->id )->update( [ 'status' => BookingStatus::PENDING ] );
		$this->setTimestamp( 'sb_bookings', $booking->id, 'created_at', gmdate( 'Y-m-d H:i:s', time() - 31 * 60 ) );
		$this->setOption( 'stripe_secret_key', '' );
		$this->sweep();
		$this->assertSame( BookingStatus::EXPIRED, $this->statusOf( $booking ) );
	}

	public function test_a_booking_the_owner_confirmed_becomes_payable_at_the_appointment(): void {
		[ $booking ] = $this->checkout( 31 );
		$booking->update( [ 'status' => BookingStatus::APPROVED ] );

		$this->sweep();

		$fresh = Booking::findOrFail( $booking->id );
		$this->assertSame( BookingStatus::APPROVED, $fresh->status );
		$this->assertSame( PaymentMethod::CASH, $fresh->payment->method );
		$this->assertTrue( $fresh->payment->canBeMarkedPaid() );
	}

	// ── The owner changes the booking ────────────────────────────────────────

	public function test_cancelling_cancels_the_payment_too(): void {
		[ $booking ] = $this->checkout();

		app( BookingService::class )->cancel( $booking->id );

		$this->assertSame( BookingStatus::CANCELLED, $this->statusOf( $booking ) );
		$this->assertSame( self::CANCEL, $this->stripeLog()[2] );
	}

	public function test_cancelling_a_booking_that_was_just_paid_keeps_the_payment_on_record(): void {
		[ $booking ]  = $this->checkout();
		$this->status = 'succeeded';

		app( BookingService::class )->cancel( $booking->id, true );

		$fresh = Booking::findOrFail( $booking->id );
		$this->assertSame( BookingStatus::CANCELLED, $fresh->status );
		$this->assertSame( PaymentStatus::COMPLETED, $fresh->payment->status );
		$owner = $this->mailTo( get_option( 'admin_email' ) );
		$this->assertStringContainsString( 'refund', end( $owner )['message'] );
	}

	public function test_an_outage_does_not_keep_the_owner_from_cancelling(): void {
		[ $booking ]  = $this->checkout();
		$this->outage = $this->outage();

		app( BookingService::class )->cancel( $booking->id );

		$this->assertSame( BookingStatus::CANCELLED, $this->statusOf( $booking ) );
	}

	public function test_a_booking_is_only_deleted_once_it_can_no_longer_be_paid(): void {
		[ $booking ]  = $this->checkout();
		$this->outage = $this->outage();

		try {
			app( BookingService::class )->delete( $booking->id );
			$this->fail( 'Expected a ValidationException.' );
		} catch ( ValidationException $e ) {
			$this->assertStringContainsString( 'Stripe', $e->getMessage() );
		}

		$this->outage = null;
		app( BookingService::class )->delete( $booking->id );
		$this->assertContains( self::CANCEL, $this->stripeLog() );
		$this->assertSame( 0, Payment::query()->count() );
	}

	public function test_deleting_a_booking_that_was_just_paid_is_refused(): void {
		[ $booking ]  = $this->checkout();
		$this->status = 'succeeded';

		$this->expectException( ValidationException::class );
		app( BookingService::class )->delete( $booking->id );
	}

	public function test_the_service_cannot_change_while_the_client_is_paying(): void {
		[ $booking ] = $this->checkout();
		$other       = $this->createBookingType(
			[
				'name'           => 'Other',
				'deposit_amount' => 900,
			]
		);
		$edit        = array_merge( $this->publicPayload( $other, '10:00:00-11:00:00' ), [ 'status' => BookingStatus::PENDING ] );

		try {
			$this->editAsAdmin( $booking->id, $edit );
			$this->fail( 'Expected a ValidationException.' );
		} catch ( ValidationException $e ) {
			$this->assertSame( 2000, Booking::findOrFail( $booking->id )->payment->amount );
		}

		$this->editAsAdmin( $booking->id, array_merge( $edit, [ 'booking_type_id' => $this->type->id, 'name' => 'Janet' ] ) );
		$this->assertSame( 'Janet', Booking::findOrFail( $booking->id )->name );
	}

	public function test_ending_a_booking_from_the_editor_cancels_the_payment(): void {
		[ $booking ] = $this->checkout();

		$this->editAsAdmin( $booking->id, array_merge( $this->publicPayload( $this->type, '10:00:00-11:00:00' ), [ 'status' => BookingStatus::REJECTED ] ) );

		$this->assertSame( BookingStatus::REJECTED, $this->statusOf( $booking ) );
		$this->assertContains( self::CANCEL, $this->stripeLog() );
	}
}
