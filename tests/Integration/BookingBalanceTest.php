<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentPurpose;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\ManageLinks;
use function Techimium\SoloBooking\app;

/** Bookings with more than one payment: the balance, what was paid in total, and deletion. */
class BookingBalanceTest extends IntegrationTestCase {

	private function booking( array $overrides = [] ): Booking {
		$date = $this->futureDate();

		return $this->storeBooking(
			array_merge(
				[
					'booking_type_id' => $this->createBookingType()->id,
					'name'            => 'Jane',
					'phone'           => '1',
					'email'           => 'jane@example.com',
					'start_local'     => "$date 10:00:00",
					'end_local'       => "$date 11:00:00",
					'start_utc'       => "$date 10:00:00",
					'end_utc'         => "$date 11:00:00",
					'business_tz'     => 'UTC',
					'amount'          => 12000,
					'status'          => BookingStatus::APPROVED,
				],
				$overrides
			)
		);
	}

	private function deposit( Booking $booking, array $overrides = [] ): Payment {
		$payment = $this->storePayment(
			$booking,
			array_merge(
				[
					'amount'  => 3000,
					'method'  => PaymentMethod::STRIPE,
					'status'  => PaymentStatus::COMPLETED,
					'paid_at' => gmdate( 'Y-m-d H:i:s' ),
				],
				$overrides
			)
		);
		$booking->updatePaidAmount();

		return $payment;
	}

	public function test_the_balance_is_recorded_once_as_cash_received_now(): void {
		$this->actAsAdmin();
		$booking = $this->booking();
		$this->deposit( $booking );
		$fired = [];
		add_action(
			HookName::BOOKING_PAID,
			static function ( Booking $booking, Payment $payment ) use ( &$fired ) {
				$fired[] = $payment->amount;
			},
			10,
			2
		);

		$before = $this->dispatch( 'GET', "/bookings/{$booking->id}" )->get_data()['data'];
		$first  = $this->dispatch( 'POST', "/bookings/{$booking->id}/balance" );
		$second = $this->dispatch( 'POST', "/bookings/{$booking->id}/balance" );

		$this->assertSame( 9000, $before['balance_due'] );
		$this->assertSame( 200, $first->get_status() );
		$this->assertSame( [ 12000, 0 ], [ $first->get_data()['data']['paid_amount'], $first->get_data()['data']['balance_due'] ] );
		$this->assertSame( 422, $second->get_status() );
		$this->assertSame( [ 9000 ], $fired );

		$payments = Booking::find( $booking->id )->payments;
		$this->assertCount( 2, $payments );
		$this->assertSame( [ PaymentPurpose::DEPOSIT, PaymentPurpose::BALANCE ], array_column( array_map( static fn ( Payment $p ) => $p->toArray(), $payments ), 'purpose' ) );
		$this->assertSame( [ PaymentMethod::CASH, PaymentStatus::COMPLETED ], [ $payments[1]->method, $payments[1]->status ] );
		$this->assertEqualsWithDelta( time(), strtotime( $payments[1]->paid_at . ' UTC' ), 5 );
		$this->assertSame( PaymentMethod::STRIPE, Booking::find( $booking->id )->payment->method, 'the first payment stays the one made with the booking' );
	}

	public function test_a_booking_without_a_payment_records_the_full_price(): void {
		$this->actAsAdmin();
		$booking = $this->booking( [ 'amount' => 5000 ] );

		$this->dispatch( 'POST', "/bookings/{$booking->id}/balance" );

		$payment = Booking::find( $booking->id )->payment;
		$this->assertSame( [ 5000, PaymentPurpose::FULL ], [ $payment->amount, $payment->purpose ] );
	}

	public function test_only_an_admin_can_record_the_balance(): void {
		$booking = $this->booking();

		$this->assertSame( 403, $this->dispatch( 'POST', "/bookings/{$booking->id}/balance" )->get_status() );
		$this->assertSame( 0, Payment::query()->count() );
	}

	/** @dataProvider balances */
	public function test_balance_due( int $expected, string $status, ?array $deposit ): void {
		$booking = $this->booking( [ 'status' => $status ] );
		if ( $deposit !== null ) {
			$this->deposit( $booking, $deposit );
		}

		$this->assertSame( $expected, Booking::find( $booking->id )->balanceDue() );
	}

	public function balances(): array {
		return [
			'nothing paid'            => [ 12000, BookingStatus::APPROVED, null ],
			'deposit paid'            => [ 9000, BookingStatus::APPROVED, [] ],
			'deposit partly refunded' => [ 9000, BookingStatus::APPROVED, [ 'refunded_amount' => 1000 ] ],
			'deposit still open'      => [ 0, BookingStatus::APPROVED, [ 'status' => PaymentStatus::PENDING ] ],
			'card failed'             => [ 12000, BookingStatus::APPROVED, [ 'status' => PaymentStatus::REJECTED ] ],
			'paid in full'            => [ 0, BookingStatus::APPROVED, [ 'amount' => 12000 ] ],
			'cancelled'               => [ 0, BookingStatus::CANCELLED, [] ],
		];
	}

	public function test_the_balance_keeps_the_currency_of_its_booking(): void {
		$this->actAsAdmin();
		$booking = $this->booking();
		$this->deposit( $booking );
		$this->setOption( 'currency', 'EUR' );

		$this->dispatch( 'POST', "/bookings/{$booking->id}/balance" );

		$this->assertSame( 'USD', Booking::find( $booking->id )->payments[1]->currency );
	}

	public function test_paid_amount_is_the_net_of_every_payment(): void {
		$this->actAsAdmin();
		$booking = $this->booking();
		$deposit = $this->deposit( $booking );
		$this->dispatch( 'POST', "/bookings/{$booking->id}/balance" );

		$deposit->update( [ 'refunded_amount' => 500 ] );
		$booking->updatePaidAmount();
		$this->assertSame( 11500, Booking::find( $booking->id )->paid_amount );

		// Money given back is not asked for again on the client's page either.
		$managed = $this->dispatch( 'GET', '/manage/' . app( ManageLinks::class )->token( $booking ) )->get_data()['data'];
		$this->assertSame( [ 11500, 0 ], [ $managed['paid_amount'], $managed['balance_due'] ] );

		$deposit->update( [ 'status' => PaymentStatus::REFUNDED ] );
		$booking->updatePaidAmount();
		$this->assertSame( 9000, Booking::find( $booking->id )->paid_amount );
	}

	/** @dataProvider deletions */
	public function test_only_a_booking_that_received_no_real_money_can_be_deleted( bool $deletable, ?array $deposit ): void {
		$this->actAsAdmin();
		$booking = $this->booking();
		if ( $deposit !== null ) {
			$this->deposit( $booking, $deposit );
		}

		$this->assertSame( $deletable, $this->dispatch( 'GET', "/bookings/{$booking->id}" )->get_data()['data']['can_delete'] );
		$this->assertSame( $deletable ? 200 : 422, $this->dispatch( 'DELETE', "/bookings/{$booking->id}" )->get_status() );
		$this->assertSame( $deletable, Booking::find( $booking->id ) === null );
		$this->assertSame( $deletable ? 0 : 1, Payment::query()->count() );
	}

	public function deletions(): array {
		return [
			'no payment' => [ true, null ],
			'unpaid'     => [ true, [ 'status' => PaymentStatus::PENDING ] ],
			'failed'     => [ true, [ 'status' => PaymentStatus::REJECTED ] ],
			'test card'  => [ true, [ 'data' => [ 'livemode' => false ] ] ],
			'live card'  => [ false, [ 'data' => [ 'livemode' => true ] ] ],
			'refunded'   => [ false, [ 'status' => PaymentStatus::REFUNDED ] ],
		];
	}

	public function test_the_database_refuses_to_lose_the_booking_of_a_payment(): void {
		global $wpdb;
		$booking = $this->booking();
		$this->deposit( $booking );

		$wpdb->suppress_errors( true );
		$deleted = $wpdb->delete( $wpdb->prefix . 'sb_bookings', [ 'id' => $booking->id ] ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
		$wpdb->suppress_errors( false );

		$this->assertFalse( $deleted );
		$this->assertNotNull( Booking::find( $booking->id ) );
	}
}
