<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Services\Booking\ManageLinks;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use function Techimium\SoloBooking\app;

class ManageBookingTest extends IntegrationTestCase {

	private BookingType $type;

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->setOption( 'business_name', 'Sunny Studio' );
		$this->setOption( 'reply_to_email', 'hello@sunny.test' );
		$this->type = $this->createBookingType(
			array(
				'name'           => 'Haircut',
				'price'          => 0,
				'deposit_amount' => 0,
			)
		);
		$this->captureMail();
	}

	private function book( array $overrides = array() ): Booking {
		$response = $this->dispatch( 'POST', '/bookings/book', $this->publicPayload( $this->type, '10:00:00-11:00:00', $overrides ), $this->publicNonce() );
		$this->assertSame( 201, $response->get_status() );

		return Booking::findOrFail( $response->get_data()['data']['booking_id'] );
	}

	private function token( Booking $booking ): string {
		return app( ManageLinks::class )->token( $booking );
	}

	public function test_the_token_shows_the_booking_to_its_customer(): void {
		$booking  = $this->book( array( 'customer_tz' => 'Asia/Tokyo' ) );
		$response = $this->dispatch( 'GET', '/manage/' . $this->token( $booking ) );
		$data     = $response->get_data()['data'];

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( $booking->id, $data['id'] );
		$this->assertSame( 'Haircut', $data['service_name'] );
		$this->assertSame( $this->futureDate() . ' 10:00:00', $data['start_local'] );
		$this->assertSame( 'UTC', $data['business_tz'] );
		$this->assertSame( 'Asia/Tokyo', $data['customer_tz'] );
		$this->assertSame( BookingStatus::APPROVED, $data['status'] );
		$this->assertTrue( $data['can_cancel'] );
		$this->assertSame( 24, $data['cancel_cutoff_hours'] );
		$this->assertSame( 'Sunny Studio', $data['business_name'] );
		$this->assertSame( 'hello@sunny.test', $data['business_email'] );
	}

	public function test_the_view_carries_amounts_and_the_payment_method(): void {
		$free = $this->dispatch( 'GET', '/manage/' . $this->token( $this->book() ) )->get_data()['data'];
		$this->assertSame( 0, $free['amount'] );
		$this->assertSame( 0, $free['paid_amount'] );
		$this->assertNull( $free['payment_method'] );
		$this->assertArrayNotHasKey( 'manage_seed', $free );

		$this->type = $this->createBookingType( array( 'name' => 'Colour', 'price' => 5000, 'deposit_amount' => 2000 ) );
		$cash       = $this->book( array( 'payment_method' => 'cash', 'date' => $this->futureDate( 6 ) ) );
		$data       = $this->dispatch( 'GET', '/manage/' . $this->token( $cash ) )->get_data()['data'];

		$this->assertSame( 5000, $data['amount'] );
		$this->assertSame( 0, $data['paid_amount'] );
		$this->assertSame( 'cash', $data['payment_method'] );
	}

	public function test_unknown_malformed_and_tampered_tokens_are_404(): void {
		$booking = $this->book();
		$token   = $this->token( $booking );
		$other   = $this->book( array( 'date' => $this->futureDate( 4 ) ) );

		foreach ( array( 'nonsense', '999999-' . str_repeat( 'a', 43 ), $booking->id . '-' . str_repeat( 'a', 43 ), $other->id . '-' . substr( $token, strpos( $token, '-' ) + 1 ) ) as $bad ) {
			$this->assertSame( 404, $this->dispatch( 'GET', '/manage/' . $bad )->get_status(), $bad );
			$this->assertSame( 404, $this->dispatch( 'POST', '/manage/' . $bad . '/cancel', array(), $this->publicNonce() )->get_status(), $bad );
		}

		$this->assertSame( BookingStatus::APPROVED, Booking::find( $booking->id )->status );
	}

	public function test_the_secret_never_appears_in_booking_json(): void {
		$booking = $this->book();
		$this->token( $booking );

		$this->assertArrayNotHasKey( 'manage_seed', Booking::find( $booking->id )->toArray() );
		$this->assertNotEmpty( Booking::find( $booking->id )->manage_seed );
	}

	public function test_cancelling_by_token_frees_the_slot_and_emails_owner_and_customer(): void {
		$booking = $this->book();
		$fired   = 0;
		add_action(
			'solo_booking/booking_cancelled_by_customer',
			static function () use ( &$fired ) {
				++$fired;
			}
		);
		$this->sentMail = array();

		$response = $this->dispatch( 'POST', '/manage/' . $this->token( $booking ) . '/cancel', array(), $this->publicNonce() );

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( BookingStatus::CANCELLED, $response->get_data()['data']['status'] );
		$this->assertFalse( $response->get_data()['data']['can_cancel'] );
		$this->assertSame( BookingStatus::CANCELLED, Booking::find( $booking->id )->status );
		$this->assertSame( 1, $fired );

		$slots = app( SlotService::class )->getMonthlySlots( $this->type, (int) gmdate( 'n', strtotime( $this->futureDate() ) ), (int) gmdate( 'Y', strtotime( $this->futureDate() ) ) );
		$this->assertContains( '10:00:00-11:00:00', $slots[ $this->futureDate() ] );

		$customerMail = $this->mailTo( 'jane@example.com' );
		$ownerMail    = $this->mailTo( get_option( 'admin_email' ) );
		$this->assertCount( 1, $customerMail );
		$this->assertCount( 1, $ownerMail );
		$this->assertSame( 'Your booking has been cancelled', $customerMail[0]['subject'] );
		$this->assertStringContainsString( 'Jane Doe cancelled their booking', $ownerMail[0]['message'] );
	}

	public function test_cancel_needs_the_public_nonce(): void {
		$booking = $this->book();

		$this->assertSame( 403, $this->dispatch( 'POST', '/manage/' . $this->token( $booking ) . '/cancel' )->get_status() );
		$this->assertSame( BookingStatus::APPROVED, Booking::find( $booking->id )->status );
	}

	public function test_cancel_is_refused_inside_the_cutoff(): void {
		$booking = $this->book();
		$this->setOption( 'cancel_cutoff_hours', '1000' );

		$view     = $this->dispatch( 'GET', '/manage/' . $this->token( $booking ) )->get_data()['data'];
		$response = $this->dispatch( 'POST', '/manage/' . $this->token( $booking ) . '/cancel', array(), $this->publicNonce() );

		$this->assertFalse( $view['can_cancel'] );
		$this->assertSame( 422, $response->get_status() );
		$this->assertStringContainsString( '1000 hours', $response->get_data()['message'] );
		$this->assertSame( BookingStatus::APPROVED, Booking::find( $booking->id )->status );
	}

	public function test_a_zero_cutoff_allows_cancelling_any_time_before_the_start(): void {
		$booking = $this->book();
		$this->setOption( 'cancel_cutoff_hours', '0' );

		$this->assertSame( 200, $this->dispatch( 'POST', '/manage/' . $this->token( $booking ) . '/cancel', array(), $this->publicNonce() )->get_status() );

		$started = $this->book( array( 'date' => $this->futureDate( 5 ) ) );
		$this->setTimestamp( 'sb_bookings', $started->id, 'start_utc', gmdate( 'Y-m-d H:i:s', strtotime( '-1 hour' ) ) );

		$this->assertSame( 422, $this->dispatch( 'POST', '/manage/' . $this->token( $started ) . '/cancel', array(), $this->publicNonce() )->get_status() );
	}

	public function test_cancel_is_refused_when_the_owner_switched_it_off_or_it_is_already_cancelled(): void {
		$booking = $this->book();
		$this->setOption( 'allow_customer_cancel', '0' );

		$this->assertFalse( $this->dispatch( 'GET', '/manage/' . $this->token( $booking ) )->get_data()['data']['can_cancel'] );
		$this->assertSame( 422, $this->dispatch( 'POST', '/manage/' . $this->token( $booking ) . '/cancel', array(), $this->publicNonce() )->get_status() );

		$this->setOption( 'allow_customer_cancel', '1' );
		$this->assertSame( 200, $this->dispatch( 'POST', '/manage/' . $this->token( $booking ) . '/cancel', array(), $this->publicNonce() )->get_status() );
		$this->assertSame( 422, $this->dispatch( 'POST', '/manage/' . $this->token( $booking ) . '/cancel', array(), $this->publicNonce() )->get_status() );
	}

	public function test_the_confirmation_email_links_to_the_booking_page_and_shows_both_timezones(): void {
		$page = self::factory()->post->create( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_content' => '[solo-booking]' ) );
		$this->setOption( 'booking_page_id', (string) $page );

		$booking = $this->book( array( 'customer_tz' => 'Asia/Tokyo' ) );
		$mail    = $this->mailTo( 'jane@example.com' );

		$this->assertCount( 1, $mail );
		$this->assertStringContainsString( get_permalink( $page ), $mail[0]['message'] );
		$this->assertStringContainsString( 'sb_manage=' . rawurlencode( $this->token( $booking ) ), $mail[0]['message'] );
		$this->assertStringContainsString( 'Asia/Tokyo', $mail[0]['message'] );
		$this->assertStringContainsString( 'Sunny Studio', $mail[0]['message'] );
		$this->assertStringContainsString( 'hello@sunny.test', $mail[0]['message'] );
		$this->assertNotEmpty( $mail[0]['attachments'] );
	}

	public function test_the_link_falls_back_to_the_home_url_without_a_booking_page(): void {
		$booking = $this->book();

		$this->assertStringStartsWith( home_url( '/' ) . '?sb_manage=' . $booking->id . '-', app( ManageLinks::class )->url( $booking ) );
	}

	public function test_the_customer_is_not_shown_a_timezone_row_when_it_matches(): void {
		$this->book( array( 'customer_tz' => 'UTC' ) );

		$this->assertStringNotContainsString( 'Your local time', $this->mailTo( 'jane@example.com' )[0]['message'] );
	}
}
