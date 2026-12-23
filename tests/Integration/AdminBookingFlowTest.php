<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Http\Middleware\RateLimitMiddleware;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;

class AdminBookingFlowTest extends IntegrationTestCase {

	private BookingType $type;

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->type = $this->createBookingType();
		$this->captureMail();
	}

	private function payload( array $overrides = [] ): array {
		return array_merge(
			[
				'booking_type_id' => $this->type->id,
				'name'            => 'Walk-in',
				'email'           => 'walkin@example.com',
				'phone'           => '555',
				'message'         => 'Front desk',
				'date'            => $this->futureDate(),
				'start_time'      => '10:00',
				'payment_status'  => 'unpaid',
				'notify_customer' => false,
			],
			$overrides
		);
	}

	public function test_admin_routes_need_manage_options(): void {
		foreach ( [ [ 'POST', '/bookings' ], [ 'POST', '/bookings/1/mark_paid' ], [ 'GET', '/admin/slots' ], [ 'POST', '/setup/booking_page' ] ] as $call ) {
			$this->assertSame( 403, $this->dispatch( $call[0], $call[1] )->get_status(), implode( ' ', $call ) );
		}
	}

	public function test_an_unpaid_admin_booking_is_confirmed_with_a_pending_payment(): void {
		$this->actAsAdmin();

		$response = $this->dispatch( 'POST', '/bookings', $this->payload() );
		$data     = $response->get_data()['data'];

		$this->assertSame( 201, $response->get_status() );
		$this->assertSame( BookingStatus::APPROVED, $data['status'] );
		$this->assertSame( 'Front desk', $data['description'] );
		$this->assertSame( 0, $data['paid_amount'] );
		$this->assertSame( 5000, $data['amount'] );
		$this->assertSame( 2000, $data['payment']['amount'] );
		$this->assertSame( PaymentMethod::CASH, $data['payment']['method'] );
		$this->assertSame( PaymentStatus::PENDING, $data['payment']['status'] );
		$this->assertArrayNotHasKey( 'manage_seed', $data );
		$this->assertSame( [], $this->sentMail );
	}

	public function test_a_paid_admin_booking_records_the_cash_as_received_and_can_notify_the_customer(): void {
		$this->actAsAdmin();
		$paid = 0;
		add_action(
			'solo_booking/booking_paid',
			static function () use ( &$paid ) {
				++$paid;
			}
		);

		$data = $this->dispatch(
			'POST',
			'/bookings',
			$this->payload(
				[
					'payment_status'  => 'paid',
					'notify_customer' => true,
				]
			)
		)->get_data()['data'];

		$this->assertSame( 2000, $data['paid_amount'] );
		$this->assertSame( PaymentStatus::COMPLETED, $data['payment']['status'] );
		$this->assertSame( 1, $paid );

		$this->assertCount( 1, $this->mailTo( 'walkin@example.com' ) );
		$this->assertCount( 0, $this->mailTo( get_option( 'admin_email' ) ), 'the owner is not alerted about their own booking' );
	}

	public function test_a_free_service_creates_no_payment(): void {
		$this->actAsAdmin();
		$free = $this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
			]
		);

		$data = $this->dispatch(
			'POST',
			'/bookings',
			$this->payload(
				[
					'booking_type_id' => $free->id,
					'payment_status'  => 'paid',
				]
			)
		)->get_data()['data'];

		$this->assertNull( $data['payment'] );
		$this->assertSame( 0, Payment::query()->count() );
	}

	public function test_admin_cannot_book_a_slot_the_business_does_not_offer(): void {
		$this->actAsAdmin();

		$this->assertSame( 422, $this->dispatch( 'POST', '/bookings', $this->payload( [ 'start_time' => '03:00' ] ) )->get_status() );
		$this->assertSame( 0, Booking::query()->count() );
	}

	public function test_admin_booking_respects_the_buffer_and_existing_bookings(): void {
		$this->actAsAdmin();
		$buffered = $this->createBookingType( [ 'buffer_time' => 30 ] );
		$this->assertSame(
			201,
			$this->dispatch(
				'POST',
				'/bookings',
				$this->payload(
					[
						'booking_type_id' => $buffered->id,
						'start_time'      => '09:00',
					]
				)
			)->get_status()
		);

		$clash = $this->dispatch(
			'POST',
			'/bookings',
			$this->payload(
				[
					'start_time' => '10:00',
					'email'      => 'b@example.com',
				]
			)
		);
		$fine  = $this->dispatch(
			'POST',
			'/bookings',
			$this->payload(
				[
					'start_time' => '11:00',
					'email'      => 'c@example.com',
				]
			)
		);

		$this->assertSame( 409, $clash->get_status() );
		$this->assertSame( 201, $fine->get_status() );
	}

	public function test_mark_paid_completes_the_pending_payment_once(): void {
		$this->actAsAdmin();
		$id   = $this->dispatch( 'POST', '/bookings', $this->payload() )->get_data()['data']['id'];
		$paid = 0;
		add_action(
			'solo_booking/booking_paid',
			static function () use ( &$paid ) {
				++$paid;
			}
		);

		$response = $this->dispatch( 'POST', "/bookings/{$id}/mark_paid" );
		$data     = $response->get_data()['data'];

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( PaymentStatus::COMPLETED, $data['payment']['status'] );
		$this->assertSame( 2000, $data['paid_amount'] );
		$this->assertSame( 1, $paid );
		$this->assertSame( 422, $this->dispatch( 'POST', "/bookings/{$id}/mark_paid" )->get_status() );
		$this->assertSame( 1, $paid );
	}

	public function test_mark_paid_refuses_card_payments_cancelled_bookings_and_missing_payments(): void {
		$this->actAsAdmin();
		$id = $this->dispatch( 'POST', '/bookings', $this->payload() )->get_data()['data']['id'];

		$card = Payment::create(
			[
				'amount' => 2000,
				'method' => PaymentMethod::STRIPE,
				'status' => PaymentStatus::PENDING,
			]
		);
		Booking::findOrFail( $id )->update( [ 'payment_id' => $card->id ] );
		$this->assertSame( 422, $this->dispatch( 'POST', "/bookings/{$id}/mark_paid" )->get_status() );

		$this->dispatch( 'PATCH', "/bookings/{$id}/cancel" );
		$this->assertSame( 422, $this->dispatch( 'POST', "/bookings/{$id}/mark_paid" )->get_status() );

		$free = $this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
			]
		);
		$none = $this->dispatch(
			'POST',
			'/bookings',
			$this->payload(
				[
					'booking_type_id' => $free->id,
					'start_time'      => '14:00',
				]
			)
		)->get_data()['data']['id'];
		$this->assertSame( 422, $this->dispatch( 'POST', "/bookings/{$none}/mark_paid" )->get_status() );
		$this->assertSame( 404, $this->dispatch( 'POST', '/bookings/99999/mark_paid' )->get_status() );
	}

	public function test_bookings_list_and_show_include_the_payment(): void {
		$this->actAsAdmin();
		$id = $this->dispatch( 'POST', '/bookings', $this->payload() )->get_data()['data']['id'];

		$this->assertSame( PaymentStatus::PENDING, $this->dispatch( 'GET', "/bookings/{$id}" )->get_data()['data']['payment']['status'] );
		$this->assertSame( PaymentStatus::PENDING, $this->dispatch( 'GET', '/bookings' )->get_data()['data']['results'][0]['payment']['status'] );
	}

	public function test_admin_slots_match_the_public_shape_and_are_not_rate_limited(): void {
		$this->actAsAdmin();
		$month = gmdate( 'Y-m', strtotime( $this->futureDate() ) );

		for ( $i = 0; $i < 70; $i++ ) {
			$response = $this->dispatch(
				'GET',
				'/admin/slots',
				[
					'booking_type_id' => $this->type->id,
					'month'           => $month,
				]
			);
		}

		$body = $response->get_data();
		$this->assertSame( 200, $response->get_status() );
		$this->assertContains( '10:00:00-11:00:00', $body['data'][ $this->futureDate() ] );

		$public = $this->dispatch(
			'GET',
			'/bookings/slots',
			[
				'type'  => $this->type->id,
				'month' => (int) substr( $month, 5 ),
				'year'  => (int) substr( $month, 0, 4 ),
			]
		)->get_data();
		$this->assertSame( $public['data'], $body['data'] );
	}

	public function test_admin_slots_validates_its_input(): void {
		$this->actAsAdmin();

		$this->assertSame(
			404,
			$this->dispatch(
				'GET',
				'/admin/slots',
				[
					'booking_type_id' => 9999,
					'month'           => '2030-01',
				]
			)->get_status()
		);
		$this->assertSame(
			422,
			$this->dispatch(
				'GET',
				'/admin/slots',
				[
					'booking_type_id' => $this->type->id,
					'month'           => 'soon',
				]
			)->get_status()
		);
	}

	public function test_public_rate_limits_bypass_admins_but_not_visitors(): void {
		$limit = new RateLimitMiddleware();

		for ( $i = 0; $i < 5; $i++ ) {
			$this->assertTrue( $limit->handle( new Request(), 'test', '5' ) );
		}
		$this->assertInstanceOf( \WP_Error::class, $limit->handle( new Request(), 'test', '5' ) );

		$this->actAsAdmin();
		$this->assertTrue( $limit->handle( new Request(), 'test', '5' ) );
	}

	public function test_a_normal_visitor_can_browse_without_hitting_a_limit(): void {
		$month = (int) gmdate( 'n', strtotime( $this->futureDate() ) );

		for ( $i = 0; $i < 40; $i++ ) {
			$this->assertSame(
				200,
				$this->dispatch(
					'GET',
					'/bookings/slots',
					[
						'type'  => $this->type->id,
						'month' => $month,
					]
				)->get_status()
			);
		}
		for ( $i = 0; $i < 40; $i++ ) {
			$this->assertSame( 200, $this->dispatch( 'GET', '/all_booking_types' )->get_status() );
		}
	}
}
