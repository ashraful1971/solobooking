<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\DashboardService;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\Enums\PaymentStatus;
use function Techimium\SoloBooking\app;

class DashboardTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
	}

	private function summary(): array {
		return app( DashboardService::class )->summary();
	}

	private function booking( array $overrides = array() ): Booking {
		$type = $this->createBookingType();
		$date = $this->futureDate();

		return Booking::create(
			array_merge(
				array(
					'booking_type_id' => $type->id,
					'name'            => 'Jane',
					'phone'           => '1',
					'email'           => 'jane@example.com',
					'start_local'     => "$date 10:00:00",
					'end_local'       => "$date 11:00:00",
					'start_utc'       => "$date 10:00:00",
					'end_utc'         => "$date 11:00:00",
					'business_tz'     => 'UTC',
					'amount'          => 9000,
					'status'          => BookingStatus::APPROVED,
				),
				$overrides
			)
		);
	}

	private function completedPayment( int $amount, string $completedAt ): void {
		$payment = Payment::create(
			array(
				'amount' => $amount,
				'method' => 'stripe',
				'status' => PaymentStatus::COMPLETED,
			)
		);
		$this->setTimestamp( 'sb_payments', $payment->id, 'updated_at', $completedAt );
	}

	public function test_revenue_is_money_received_in_the_last_seven_days_not_all_time_booking_value(): void {
		$this->booking();
		$this->completedPayment( 2000, gmdate( 'Y-m-d H:i:s' ) );
		$this->completedPayment( 700, gmdate( 'Y-m-d H:i:s', time() - 3 * DAY_IN_SECONDS ) );
		$this->completedPayment( 5000, gmdate( 'Y-m-d H:i:s', time() - 10 * DAY_IN_SECONDS ) );

		$data = $this->summary();

		// The old metric summed the all-time `amount` of approved bookings.
		$this->assertSame( 9000, (int) Booking::query()->where( 'status', BookingStatus::APPROVED )->sum( 'amount' ) );
		$this->assertSame( 2700, $data['total_revenue'] );
		$this->assertSame( 2700, array_sum( $data['trends']['revenue'] ) );
	}

	public function test_pending_and_refunded_payments_are_not_revenue(): void {
		foreach ( array( PaymentStatus::PENDING, PaymentStatus::REFUNDED ) as $status ) {
			$payment = Payment::create(
				array(
					'amount' => 1000,
					'method' => 'stripe',
					'status' => $status,
				)
			);
			$this->setTimestamp( 'sb_payments', $payment->id, 'updated_at', gmdate( 'Y-m-d H:i:s' ) );
		}

		$this->assertSame( 0, $this->summary()['total_revenue'] );
	}

	public function test_trends_are_seven_zero_filled_days_oldest_first(): void {
		$this->booking();
		$this->completedPayment( 300, gmdate( 'Y-m-d H:i:s', time() - DAY_IN_SECONDS ) );

		$trends = $this->summary()['trends'];

		$this->assertCount( 7, $trends['bookings'] );
		$this->assertSame( 1, $trends['bookings'][6] );
		$this->assertSame( array( 0, 0, 0, 0, 0, 300, 0 ), $trends['revenue'] );
	}

	public function test_counts_and_upcoming_bookings(): void {
		$this->booking();
		$this->booking( array( 'status' => BookingStatus::PENDING ) );
		$this->booking( array( 'status' => BookingStatus::CANCELLED ) );

		$data = $this->summary();

		$this->assertSame( 3, $data['total_bookings'] );
		$this->assertSame( 1, $data['approved_bookings'] );
		$this->assertSame( 1, $data['pending_bookings'] );
		$this->assertCount( 2, $data['upcoming_bookings'] );
		$this->assertSame( 'Consultation', $data['upcoming_bookings'][0]['service'] );
		$this->assertSame( 60, $data['upcoming_bookings'][0]['duration'] );
		$this->assertSame( array( 'id', 'name', 'amount', 'start_local', 'end_local', 'status', 'service', 'duration' ), array_keys( $data['upcoming_bookings'][0] ) );
	}

	public function test_todays_bookings_use_the_business_local_day(): void {
		$today = gmdate( 'Y-m-d' );
		$this->booking(
			array(
				'start_local' => "$today 23:00:00",
				'end_local'   => "$today 23:30:00",
			)
		);
		$this->booking();

		$this->assertCount( 1, $this->summary()['today_bookings'] );
	}
}
