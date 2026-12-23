<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;

class PolishQaFindingsTest extends IntegrationTestCase {

	private function booking( array $overrides = array(), ?string $paymentStatus = null ): Booking {
		$type = $this->createBookingType();
		$data = array_merge(
			array(
				'booking_type_id' => $type->id,
				'name'            => 'Jane Doe',
				'phone'           => '+1 555 0100',
				'email'           => 'jane@example.com',
				'status'          => BookingStatus::APPROVED,
				'start_utc'       => gmdate( 'Y-m-d 10:00:00', strtotime( '+3 days' ) ),
				'end_utc'         => gmdate( 'Y-m-d 11:00:00', strtotime( '+3 days' ) ),
				'start_local'     => gmdate( 'Y-m-d 10:00:00', strtotime( '+3 days' ) ),
				'end_local'       => gmdate( 'Y-m-d 11:00:00', strtotime( '+3 days' ) ),
			),
			$overrides
		);

		if ( null !== $paymentStatus ) {
			$payment            = Payment::create(
				array(
					'amount' => 2000,
					'method' => PaymentMethod::CASH,
					'status' => $paymentStatus,
				)
			);
			$data['payment_id'] = $payment->id;
		}

		return Booking::create( $data );
	}

	public function test_search_matches_customer_email_and_phone(): void {
		$match = $this->booking();
		$this->booking( array( 'name' => 'Other', 'email' => 'zed@example.com', 'phone' => '999' ) );

		$this->assertSame( array( $match->id ), Booking::search( 'jane@example' ) );
		$this->assertSame( array( $match->id ), Booking::search( '555 0100' ) );
	}

	public function test_a_booking_with_a_completed_payment_cannot_be_deleted(): void {
		$this->actAsAdmin();
		$booking = $this->booking( array(), PaymentStatus::COMPLETED );

		$response = $this->dispatch( 'DELETE', '/bookings/' . $booking->id );

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame( 'This booking has a recorded payment. Cancel it instead to keep your payment records accurate.', $response->get_data()['message'] );
		$this->assertNotNull( Booking::find( $booking->id ) );
		$this->assertNotNull( Payment::find( (int) $booking->payment_id ) );
	}

	public function test_deleting_a_booking_also_deletes_its_unfinished_payment(): void {
		$this->actAsAdmin();
		$booking   = $this->booking( array(), PaymentStatus::PENDING );
		$paymentId = (int) $booking->payment_id;

		$response = $this->dispatch( 'DELETE', '/bookings/' . $booking->id );

		$this->assertSame( 200, $response->get_status() );
		$this->assertNull( Booking::find( $booking->id ) );
		$this->assertNull( Payment::find( $paymentId ) );
	}

	public function test_status_labels_say_confirmed_for_approved(): void {
		$this->assertSame( 'Confirmed', BookingStatus::label( BookingStatus::APPROVED ) );
		$this->assertSame( 'Pending', BookingStatus::label( BookingStatus::PENDING ) );
	}
}
