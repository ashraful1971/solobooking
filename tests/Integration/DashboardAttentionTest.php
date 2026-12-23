<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use function Techimium\SoloBooking\app;

class DashboardAttentionTest extends DashboardTestCase {

	private function attention(): array {
		return $this->summary()['attention'];
	}

	private function cashDue( string $start, string $end, string $name = 'Cash', string $status = BookingStatus::APPROVED ) {
		$payment = $this->payment( PaymentMethod::CASH, PaymentStatus::PENDING );

		return $this->bookingAt(
			$start,
			$end,
			[
				'name'       => $name,
				'payment_id' => $payment->id,
				'status'     => $status,
			]
		);
	}

	public function test_pending_checkouts_and_finished_unpaid_cash_are_listed_oldest_first(): void {
		$this->cashDue( '2026-12-15 09:00:00', '2026-12-15 10:00:00', 'Yesterday cash' );
		$this->bookingAt(
			'2026-12-17 10:00:00',
			'2026-12-17 11:00:00',
			[
				'name'   => 'Checkout',
				'status' => BookingStatus::PENDING,
			]
		);
		$this->cashDue( '2026-12-16 09:00:00', '2026-12-16 10:00:00', 'Today cash' );

		$attention = $this->attention();

		$this->assertSame( 3, $attention['total'] );
		$this->assertSame( [ 'Yesterday cash', 'Today cash', 'Checkout' ], array_column( $attention['items'], 'name' ) );
		$this->assertSame( [ 'cash_due', 'cash_due', 'pending' ], array_column( $attention['items'], 'reason' ) );
	}

	public function test_upcoming_cash_and_other_cases_are_not_attention(): void {
		$this->cashDue( '2026-12-17 09:00:00', '2026-12-17 10:00:00', 'Upcoming cash' );
		$this->cashDue( '2026-12-16 14:00:00', '2026-12-16 15:00:00', 'Still running' );
		$this->cashDue( '2026-12-14 09:00:00', '2026-12-14 10:00:00', 'Cancelled', BookingStatus::CANCELLED );
		$this->cashDue( '2026-12-14 11:00:00', '2026-12-14 12:00:00', 'Expired', BookingStatus::EXPIRED );
		$card = $this->payment( PaymentMethod::STRIPE, PaymentStatus::PENDING );
		$this->bookingAt(
			'2026-12-14 13:00:00',
			'2026-12-14 14:00:00',
			[
				'name'       => 'Card approved',
				'payment_id' => $card->id,
			]
		);
		$paid = $this->payment( PaymentMethod::CASH, PaymentStatus::COMPLETED );
		$this->bookingAt(
			'2026-12-14 15:00:00',
			'2026-12-14 16:00:00',
			[
				'name'       => 'Paid',
				'payment_id' => $paid->id,
			]
		);

		$this->assertSame( 0, $this->attention()['total'] );
		$this->assertSame( [], $this->attention()['items'] );
	}

	public function test_total_counts_every_match_before_the_limit(): void {
		for ( $i = 1; $i <= 7; $i++ ) {
			$day = sprintf( '2026-12-%02d', $i );
			$this->cashDue( "$day 09:00:00", "$day 10:00:00", "Cash $i" );
		}
		$this->bookingAt(
			'2026-12-20 09:00:00',
			'2026-12-20 10:00:00',
			[
				'status' => BookingStatus::PENDING,
				'name'   => 'Checkout',
			]
		);

		$attention = $this->attention();

		$this->assertSame( 8, $attention['total'] );
		$this->assertSame( [ 'Cash 1', 'Cash 2', 'Cash 3', 'Cash 4', 'Cash 5' ], array_column( $attention['items'], 'name' ) );
	}

	public function test_marking_cash_paid_clears_the_item(): void {
		$booking = $this->cashDue( '2026-12-15 09:00:00', '2026-12-15 10:00:00' );
		$this->assertSame( 1, $this->attention()['total'] );

		app( BookingService::class )->markPaid( $booking->id );

		$this->assertSame( 0, $this->attention()['total'] );
	}
}
