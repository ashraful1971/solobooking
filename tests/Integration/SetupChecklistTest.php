<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Admin\Menus\BookingTypes;
use Techimium\SoloBooking\App\Admin\Menus\Options;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Settings\BookingPage;
use Techimium\SoloBooking\App\Services\Settings\SetupService;
use Techimium\SoloBooking\App\Shortcodes\BookingForm;
use function Techimium\SoloBooking\app;

class SetupChecklistTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->actAsAdmin();
	}

	private function setupStatus(): array {
		return app( SetupService::class )->status();
	}

	public function test_a_fresh_site_has_nothing_set_up(): void {
		$status = $this->setupStatus();

		$this->assertSame(
			[ false, false, false, false, false, false, true, null ],
			[
				$status['has_service'],
				$status['has_availability'],
				$status['has_booking_page'],
				$status['has_bookings'],
				$status['payments_ready'],
				$status['payments_blocked'],
				$status['accepts_cash'],
				$status['booking_page'],
			]
		);
	}

	public function test_each_flag_turns_on_when_its_step_is_done(): void {
		$this->createBookingType();
		$this->assertTrue( $this->setupStatus()['has_service'] );

		$this->setOption( 'availability', wp_json_encode( [ 'monday' => [] ] ) );
		$this->assertFalse( $this->setupStatus()['has_availability'] );
		$this->setOption(
			'availability',
			wp_json_encode(
				[
					'monday' => [
						[
							'start' => '09:00:00',
							'end'   => '17:00:00',
						],
					],
				]
			)
		);
		$this->assertTrue( $this->setupStatus()['has_availability'] );

		$this->setOption( 'stripe_publishable_key', 'pk' );
		$this->setOption( 'stripe_secret_key', 'sk' );
		$this->assertFalse( $this->setupStatus()['payments_ready'], 'a webhook secret is needed to confirm card payments' );
		$this->setOption( 'stripe_webhook_secret', 'whsec' );
		$this->assertTrue( $this->setupStatus()['payments_ready'] );
	}

	public function test_archived_services_do_not_count(): void {
		$this->createBookingType( [ 'active' => false ] );

		$this->assertFalse( $this->setupStatus()['has_service'] );
	}

	public function test_creating_the_booking_page_is_idempotent(): void {
		$first  = $this->dispatch( 'POST', '/setup/booking_page' );
		$second = $this->dispatch( 'POST', '/setup/booking_page' );
		$data   = $first->get_data()['data'];
		$page   = get_post( (int) Option::get( 'booking_page_id' ) );

		$this->assertSame( 200, $first->get_status() );
		$again = $second->get_data()['data'];
		$this->assertTrue( $data['created'] );
		$this->assertFalse( $again['created'] );
		unset( $data['created'], $again['created'] );
		$this->assertSame( $data, $again );
		$this->assertSame( 'Book an appointment', $page->post_title );
		$this->assertSame( 'publish', $page->post_status );
		$this->assertSame( '<!-- wp:solo-booking/booking-form /-->', $page->post_content );
		$this->assertSame( get_permalink( $page ), $data['url'] );
		$this->assertStringContainsString( 'post=' . $page->ID, $data['edit_url'] );
		$this->assertCount(
			1,
			get_posts(
				[
					'post_type'   => 'page',
					'title'       => 'Book an appointment',
					'numberposts' => -1,
				]
			)
		);

		$setup = $this->setupStatus();
		$this->assertTrue( $setup['has_booking_page'] );
		$this->assertSame( $data['url'], $setup['booking_page']['url'] );
	}

	public function test_an_existing_page_with_the_shortcode_is_reused(): void {
		$id = self::factory()->post->create(
			[
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_content' => 'Hi [solo-booking]',
			]
		);

		$data = $this->dispatch( 'POST', '/setup/booking_page' )->get_data()['data'];

		$this->assertSame( get_permalink( $id ), $data['url'] );
		$this->assertSame( (string) $id, Option::get( 'booking_page_id' ) );
	}

	public function test_an_existing_page_with_the_block_is_reused(): void {
		$id = self::factory()->post->create(
			[
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_content' => '<!-- wp:solo-booking/booking-form /-->',
			]
		);

		$data = $this->dispatch( 'POST', '/setup/booking_page' )->get_data()['data'];

		$this->assertSame( get_permalink( $id ), $data['url'] );
		$this->assertSame( (string) $id, Option::get( 'booking_page_id' ) );
	}

	public function test_a_trashed_booking_page_is_replaced(): void {
		$first = $this->dispatch( 'POST', '/setup/booking_page' )->get_data()['data'];
		wp_trash_post( (int) Option::get( 'booking_page_id' ) );

		$this->assertFalse( $this->setupStatus()['has_booking_page'] );
		$second = $this->dispatch( 'POST', '/setup/booking_page' )->get_data()['data'];

		$this->assertNotSame( $first['url'], $second['url'] );
	}

	public function test_rendering_the_shortcode_on_a_page_records_it(): void {
		$id = self::factory()->post->create(
			[
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_content' => '[solo-booking]',
			]
		);
		$this->go_to( get_permalink( $id ) );

		( new BookingPage() )->recordIfMissing( (int) get_queried_object_id() );

		$this->assertSame( (string) $id, Option::get( 'booking_page_id' ) );

		$other = self::factory()->post->create(
			[
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_content' => '[solo-booking]',
			]
		);
		( new BookingPage() )->recordIfMissing( $other );
		$this->assertSame( (string) $id, Option::get( 'booking_page_id' ), 'a published recorded page is kept' );
	}

	public function test_the_new_settings_can_be_saved_and_are_clamped(): void {
		$this->dispatch(
			'POST',
			'/options',
			[
				'reminder_hours'        => 48,
				'allow_customer_cancel' => '0',
				'cancel_cutoff_hours'   => -5,
			]
		);

		$this->assertSame( '48', Option::get( 'reminder_hours' ) );
		$this->assertSame( '0', Option::get( 'allow_customer_cancel' ) );
		$this->assertSame( '0', Option::get( 'cancel_cutoff_hours' ) );
	}

	public function test_menu_labels_use_the_product_names(): void {
		$this->assertSame( 'Services', ( new BookingTypes() )->menuTitle() );
		$this->assertSame( 'Settings', ( new Options() )->menuTitle() );
		$this->assertSame( 'solo-booking#/settings', ( new Options() )->menuSlug() );
	}

	public function test_payments_are_blocked_only_when_no_method_is_offered_and_a_service_needs_payment(): void {
		$this->setOption( 'accept_cash', '0' );
		$this->assertFalse( $this->setupStatus()['payments_blocked'], 'no services yet' );

		$this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
			]
		);
		$this->assertFalse( $this->setupStatus()['payments_blocked'], 'free services need no payment' );

		$this->createBookingType();
		$this->assertTrue( $this->setupStatus()['payments_blocked'] );
		$this->assertTrue( $this->dispatch( 'GET', '/options' )->get_data()['payments_blocked'] );

		$this->setOption( 'accept_cash', '1' );
		$this->assertFalse( $this->setupStatus()['payments_blocked'] );
	}
}
