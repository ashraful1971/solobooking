<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;

abstract class PaymentsTestCase extends IntegrationTestCase {

	protected BookingType $type;

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->type = $this->createBookingType( array( 'name' => 'Strategy session', 'price' => 12000 ) );
	}

	protected function ago( float $days ): string {
		return gmdate( 'Y-m-d H:i:s', (int) ( time() - $days * DAY_IN_SECONDS ) );
	}

	/**
	 * A payment created at $created (UTC) and, when completed or refunded, received at $paid.
	 * $booking: overrides for a linked booking, or null for none.
	 */
	protected function pay( array $attributes = array(), ?array $booking = array(), ?string $created = null ): Payment {
		$status  = $attributes['status'] ?? PaymentStatus::COMPLETED;
		$created = $created ?? $this->ago( 0.01 );
		$payment = Payment::create(
			array_merge(
				array(
					'amount'  => 3000,
					'method'  => PaymentMethod::STRIPE,
					'status'  => $status,
					'paid_at' => in_array( $status, array( PaymentStatus::COMPLETED, PaymentStatus::REFUNDED ), true ) ? $created : null,
				),
				$attributes
			)
		);
		$this->setTimestamp( 'sb_payments', $payment->id, 'created_at', $created );

		if ( null !== $booking ) {
			$start = $booking['start_utc'] ?? gmdate( 'Y-m-d H:i:s', time() + 2 * DAY_IN_SECONDS );
			$end   = gmdate( 'Y-m-d H:i:s', strtotime( $start ) + HOUR_IN_SECONDS );
			unset( $booking['start_utc'] );
			Booking::create(
				array_merge(
					array(
						'booking_type_id' => $this->type->id,
						'payment_id'      => $payment->id,
						'name'            => 'Ana Lima',
						'phone'           => '555-0100',
						'email'           => 'ana@example.com',
						'start_local'     => $start,
						'end_local'       => $end,
						'start_utc'       => $start,
						'end_utc'         => $end,
						'business_tz'     => 'UTC',
						'amount'          => 12000,
						'paid_amount'     => 0,
						'status'          => BookingStatus::APPROVED,
					),
					$booking
				)
			);
		}

		return Payment::find( $payment->id );
	}

	protected function get( string $route, array $query = array(), int $status = 200 ): array {
		$this->actAsAdmin();
		$response = $this->dispatch( 'GET', $route, $query );
		$this->assertSame( $status, $response->get_status(), (string) wp_json_encode( $response->get_data() ) );

		return 200 === $status ? $response->get_data()['data'] : $response->get_data();
	}

	protected function ids( array $page ): array {
		return array_map( static fn ( array $row ) => $row['id'], $page['results'] );
	}
}
