<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\FormDesign;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\Core\Support\WallClock;
use function Techimium\SoloBooking\app;

class SettingsApiTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->actAsAdmin();
		$this->setOption( 'business_timezone', 'UTC' );
	}

	public function test_form_design_sanitizes_case_and_whitespace(): void {
		$this->assertSame( 'tempo', FormDesign::sanitize( ' Tempo ' ) );
		$this->assertSame( 'coast', FormDesign::sanitize( 'COAST' ) );
		$this->assertNull( FormDesign::sanitize( 'retro' ) );
		$this->assertNull( FormDesign::sanitize( '' ) );
		$this->assertNull( FormDesign::sanitize( array( 'coast' ) ) );
		$this->assertNull( FormDesign::sanitize( 1 ) );
		$this->assertSame( array( 'coast', 'bloom', 'tempo' ), FormDesign::all() );
	}

	public function test_form_design_is_stored_sanitized(): void {
		$response = $this->dispatch( 'POST', '/options', array( 'form_design' => 'Tempo ' ) );

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( 'tempo', Option::get( 'form_design' ) );
	}

	public function test_an_invalid_design_rejects_the_whole_request_with_a_field_error(): void {
		$response = $this->dispatch(
			'POST',
			'/options',
			array(
				'bio'         => 'Changed bio',
				'form_design' => 'retro',
			)
		);

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame( 'Choose one of the available form designs.', $response->get_data()['errors']['form_design'] );
		$this->assertSame( 'Choose one of the available form designs.', $response->get_data()['message'] );
		$this->assertNull( Option::get( 'bio' ) );
		$this->assertNull( Option::get( 'form_design' ) );
	}

	public function test_every_invalid_field_is_reported_in_one_map(): void {
		$response = $this->dispatch(
			'POST',
			'/options',
			array(
				'timezone_mode'  => 'moon',
				'admin_email'    => 'not-an-email',
				'reply_to_email' => 'also bad',
				'redirect_url'   => 'https://elsewhere.example/',
			)
		);

		$this->assertSame( 422, $response->get_status() );
		$errors = $response->get_data()['errors'];
		$this->assertSame( array( 'timezone_mode', 'admin_email', 'reply_to_email', 'redirect_url' ), array_keys( $errors ) );
		$this->assertSame( 'Choose how times are shown to clients.', $errors['timezone_mode'] );
		$this->assertSame( 'Enter a valid email address.', $errors['admin_email'] );
		$this->assertNull( Option::get( 'timezone_mode' ) );
	}

	public function test_valid_and_empty_emails_and_time_zone_modes_are_stored(): void {
		$response = $this->dispatch(
			'POST',
			'/options',
			array(
				'admin_email'    => 'owner@example.com',
				'reply_to_email' => '',
				'timezone_mode'  => 'customer',
			)
		);

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( 'owner@example.com', Option::get( 'admin_email' ) );
		$this->assertSame( '', Option::get( 'reply_to_email' ) );
		$this->assertSame( 'customer', Option::get( 'timezone_mode' ) );
	}

	public function test_other_validation_errors_keep_an_empty_errors_map(): void {
		$response = $this->dispatch( 'POST', '/schedule_exceptions', array( 'type' => 'nope', 'date' => '2026-12-24' ) );

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame( array(), $response->get_data()['errors'] );
	}

	public function test_settings_endpoints_reject_visitors_and_subscribers(): void {
		$exception = ScheduleException::create(
			array(
				'type'      => 'block',
				'start_utc' => '2026-12-24 00:00:00',
				'end_utc'   => '2026-12-25 00:00:00',
				'source'    => 'manual',
			)
		);
		$calls = array(
			array( 'GET', '/options', array() ),
			array( 'POST', '/options', array( 'bio' => 'Hacked' ) ),
			array( 'GET', '/schedule_exceptions', array() ),
			array( 'POST', '/schedule_exceptions', array( 'type' => 'block', 'date' => '2026-12-26' ) ),
			array( 'DELETE', '/schedule_exceptions/' . $exception->id, array() ),
			array( 'POST', '/hours_preview', array( 'dates' => array( '2026-12-24' ) ) ),
		);

		foreach ( array( 0, self::factory()->user->create( array( 'role' => 'subscriber' ) ) ) as $user ) {
			wp_set_current_user( $user );
			foreach ( $calls as [ $method, $route, $body ] ) {
				$this->assertSame( 403, $this->dispatch( $method, $route, $body )->get_status(), "$method $route" );
			}
		}

		$this->assertNull( Option::get( 'bio' ) );
		$this->assertSame( 1, ScheduleException::query()->count() );
	}

	public function test_hours_preview_projects_draft_hours_with_staged_and_removed_dates(): void {
		$saved = ScheduleException::create(
			array(
				'type'      => 'block',
				'start_utc' => '2026-12-21 00:00:00',
				'end_utc'   => '2026-12-22 00:00:00',
				'source'    => 'manual',
			)
		);
		ScheduleException::create(
			array(
				'type'      => 'block',
				'start_utc' => '2026-12-22 12:00:00',
				'end_utc'   => '2026-12-22 13:00:00',
				'source'    => 'manual',
			)
		);

		$response = $this->dispatch(
			'POST',
			'/hours_preview',
			array(
				'availability' => array(
					'monday'    => array( array( 'start' => '09:00:00', 'end' => '17:00:00' ) ),
					'tuesday'   => array( array( 'start' => '09:00:00', 'end' => '23:59:59' ) ),
					'wednesday' => array( array( 'start' => '09:00:00', 'end' => '17:00:00' ) ),
				),
				'creates'      => array(
					array( 'type' => 'open', 'date' => '2026-12-23', 'start' => '10:00', 'end' => '12:00' ),
					array( 'type' => 'block', 'date' => '2026-12-24', 'start' => '00:00', 'end' => '24:00' ),
				),
				'deletes'      => array( $saved->id ),
				'dates'        => array( '2026-12-22', '2026-12-21', '2026-12-23', '2026-12-24', '2026-12-26' ),
			)
		);

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame(
			array(
				'2026-12-21' => array( array( 'start' => '09:00', 'end' => '17:00' ) ),
				'2026-12-22' => array( array( 'start' => '09:00', 'end' => '12:00' ), array( 'start' => '13:00', 'end' => '24:00' ) ),
				'2026-12-23' => array( array( 'start' => '10:00', 'end' => '12:00' ) ),
				'2026-12-24' => array(),
				'2026-12-26' => array(),
			),
			$response->get_data()['data']
		);
	}

	public function test_hours_preview_rejects_invalid_input(): void {
		$bad = array(
			array( 'dates' => array() ),
			array( 'dates' => array( '2026-02-30' ) ),
			array( 'dates' => array( '2026-01-01', '2028-01-01' ) ),
			array(
				'dates'        => array( '2026-12-21' ),
				'availability' => array( 'monday' => array( array( 'start' => '17:00', 'end' => '09:00' ) ) ),
			),
			array(
				'dates'   => array( '2026-12-21' ),
				'creates' => array( array( 'type' => 'party', 'date' => '2026-12-21', 'start' => '09:00', 'end' => '10:00' ) ),
			),
		);

		foreach ( $bad as $body ) {
			$this->assertSame( 422, $this->dispatch( 'POST', '/hours_preview', $body )->get_status(), (string) wp_json_encode( $body ) );
		}
	}

	public function test_wall_clock_reads_midnight_ends_as_1440(): void {
		$this->assertSame( 1440, WallClock::minutes( '23:59:59' ) );
		$this->assertSame( 1440, WallClock::minutes( '24:00' ) );
		$this->assertSame( 1440, WallClock::minutes( '24:00:00' ) );
		$this->assertSame( 1439, WallClock::minutes( '23:59' ) );
		$this->assertSame( 570, WallClock::minutes( '09:30:00' ) );
		$this->assertNull( WallClock::minutes( '24:30' ) );
		$this->assertNull( WallClock::minutes( '9:00' ) );
		$this->assertNull( WallClock::minutes( 900 ) );
	}

	public function test_a_midnight_end_offers_the_last_slot_of_the_day(): void {
		$this->assertSame(
			200,
			$this->dispatch(
				'POST',
				'/options',
				array(
					'availability' => (string) wp_json_encode(
						array_fill_keys(
							array( 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday' ),
							array( array( 'start' => '22:00:00', 'end' => '23:59:59' ) )
						)
					),
					'min_notice'   => '0',
				)
			)->get_status()
		);
		$hour = $this->createBookingType();
		$half = $this->createBookingType( array( 'name' => 'Short', 'duration' => 30 ) );
		$date = $this->futureDate();
		$time = strtotime( $date );
		$args = array( 'month' => (int) gmdate( 'n', $time ), 'year' => (int) gmdate( 'Y', $time ) );

		$hourly = $this->dispatch( 'GET', '/bookings/slots', $args + array( 'type' => $hour->id ) )->get_data()['data'][ $date ];
		$this->assertSame( array( '22:00:00-23:00:00', '23:00:00-00:00:00' ), $hourly );
		$short = $this->dispatch( 'GET', '/bookings/slots', $args + array( 'type' => $half->id ) )->get_data()['data'][ $date ];
		$this->assertContains( '23:30:00-00:00:00', $short );

		$result  = app( BookingService::class )->createFromPublic(
			$this->publicPayload( $half, '23:30:00-00:00:00', array( 'payment_method' => PaymentMethod::CASH ) )
		);
		$booking = Booking::findOrFail( (int) $result['booking_id'] );
		$this->assertSame( $date . ' 23:30:00', $booking->start_utc );
		$this->assertSame( gmdate( 'Y-m-d', $time + DAY_IN_SECONDS ) . ' 00:00:00', $booking->end_utc );
	}

	public function test_malformed_weekly_hours_are_rejected_and_nothing_is_stored(): void {
		$bad = array(
			'{"monday":["x"]}',
			'{"monday":[{"start":"09:00:00"}]}',
			'{"monday":[{"start":"17:00:00","end":"09:00:00"}]}',
			'{"monday":[{"start":"09:00:00","end":"12:00:00"},{"start":"11:00:00","end":"13:00:00"}]}',
			'{"monday":[{"start":"9am","end":"12:00:00"}]}',
			'{"funday":[]}',
			'{"monday":{"start":"09:00:00","end":"12:00:00"}}',
			'["monday"]',
			'not json',
		);

		foreach ( $bad as $value ) {
			$response = $this->dispatch( 'POST', '/options', array( 'availability' => $value, 'bio' => 'Changed' ) );
			$this->assertSame( 422, $response->get_status(), $value );
			$this->assertArrayHasKey( 'availability', $response->get_data()['errors'], $value );
		}
		$this->assertNull( Option::get( 'availability' ) );
		$this->assertNull( Option::get( 'bio' ) );

		$good = '{"monday":[{"start":"09:00:00","end":"12:00:00"},{"start":"12:00:00","end":"23:59:59"}],"sunday":[]}';
		$this->assertSame( 200, $this->dispatch( 'POST', '/options', array( 'availability' => $good ) )->get_status() );
		$this->assertSame( $good, Option::get( 'availability' ) );
	}

	public function test_booking_rules_must_be_whole_numbers_within_bounds(): void {
		$response = $this->dispatch(
			'POST',
			'/options',
			array(
				'min_notice'    => '721',
				'max_advance'   => '0',
				'buffer_after'  => '-5',
				'buffer_before' => '1.5',
				'bio'           => 'Changed',
			)
		);

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame(
			array(
				'min_notice'    => 'Enter a whole number from 0 to 720.',
				'max_advance'   => 'Enter a whole number from 1 to 366.',
				'buffer_before' => 'Enter a whole number from 0 to 240.',
				'buffer_after'  => 'Enter a whole number from 0 to 240.',
			),
			$response->get_data()['errors']
		);
		$this->assertNull( Option::get( 'bio' ) );

		foreach ( array( array( 'max_advance' => '367' ), array( 'buffer_after' => '241' ), array( 'min_notice' => 'abc' ), array( 'min_notice' => '' ) ) as $body ) {
			$this->assertSame( 422, $this->dispatch( 'POST', '/options', $body )->get_status(), (string) wp_json_encode( $body ) );
		}

		$ok = array(
			'min_notice'    => '720',
			'max_advance'   => '366',
			'buffer_after'  => '240',
			'buffer_before' => '0',
		);
		$this->assertSame( 200, $this->dispatch( 'POST', '/options', $ok )->get_status() );
		foreach ( $ok as $key => $value ) {
			$this->assertSame( $value, Option::get( $key ) );
		}
		$this->assertSame( 200, $this->dispatch( 'POST', '/options', array( 'min_notice' => 4 ) )->get_status() );
	}

	public function test_a_zero_decimal_currency_rejects_the_whole_request(): void {
		$this->setOption( 'currency', 'USD' );

		$response = $this->dispatch(
			'POST',
			'/options',
			array(
				'bio'      => 'Changed bio',
				'currency' => 'JPY',
			)
		);

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame( 'Choose one of the supported currencies.', $response->get_data()['errors']['currency'] );
		$this->assertNull( Option::get( 'bio' ) );
		$this->assertSame( 'USD', Option::get( 'currency' ) );
	}

	public function test_a_supported_currency_is_stored_upper_case(): void {
		$this->assertSame( 200, $this->dispatch( 'POST', '/options', array( 'currency' => 'eur' ) )->get_status() );
		$this->assertSame( 'EUR', Option::get( 'currency' ) );
		$this->assertSame( 422, $this->dispatch( 'POST', '/options', array( 'currency' => array( 'EUR' ) ) )->get_status() );
	}

	public function test_an_unchanged_legacy_currency_does_not_block_other_settings(): void {
		$this->setOption( 'currency', 'JPY' );

		$response = $this->dispatch(
			'POST',
			'/options',
			array(
				'bio'      => 'Kept',
				'currency' => 'JPY',
			)
		);

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( 'Kept', Option::get( 'bio' ) );
		$this->assertSame( 'JPY', Option::get( 'currency' ) );
		$this->assertSame( 422, $this->dispatch( 'POST', '/options', array( 'currency' => 'KRW' ) )->get_status() );
	}
}
