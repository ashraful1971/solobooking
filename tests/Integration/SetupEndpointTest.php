<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Models\Option;
use WP_REST_Request;

class SetupEndpointTest extends DashboardTestCase {

	private function setup_(): array {
		return $this->dispatch( 'GET', '/setup' )->get_data()['data'];
	}

	private function pageCount(): int {
		return count(
			get_posts(
				[
					'post_type'   => 'page',
					'post_status' => 'any',
					'numberposts' => -1,
				]
			)
		);
	}

	public function test_it_is_admin_only(): void {
		wp_set_current_user( 0 );
		$this->assertContains( rest_do_request( new WP_REST_Request( 'GET', '/solo-booking/v1/setup' ) )->get_status(), [ 401, 403 ] );

		wp_set_current_user( self::factory()->user->create( [ 'role' => 'editor' ] ) );
		$this->assertContains( rest_do_request( new WP_REST_Request( 'GET', '/solo-booking/v1/setup' ) )->get_status(), [ 401, 403 ] );
	}

	public function test_a_fresh_site_has_the_full_shape(): void {
		$this->actAsAdmin();
		$data = $this->setup_();

		$this->assertSame(
			[ 'has_service', 'has_availability', 'has_booking_page', 'has_bookings', 'payments_ready', 'payments_blocked', 'accepts_cash', 'booking_page', 'profile', 'hours', 'services' ],
			array_keys( $data )
		);
		$this->assertNull( $data['booking_page'] );
		$this->assertSame( 0, $data['hours']['weekdays'] );
		$this->assertSame(
			[
				'total_count'  => 0,
				'active_count' => 0,
				'preview'      => [],
			],
			$data['services']
		);
		$this->assertArrayNotHasKey( 'setup', $this->dispatch( 'GET', '/dashboard' )->get_data()['data'] );
	}

	public function test_has_bookings_counts_history_but_not_abandoned_holds(): void {
		$this->actAsAdmin();

		$this->bookingAt( '2026-12-01 10:00:00', '2026-12-01 11:00:00', [ 'status' => BookingStatus::EXPIRED ] );
		$this->assertFalse( $this->setup_()['has_bookings'] );

		$this->bookingAt( '2025-01-01 10:00:00', '2025-01-01 11:00:00', [ 'status' => BookingStatus::CANCELLED ] );
		$this->assertTrue( $this->setup_()['has_bookings'] );
	}

	public function test_services_summary_and_hours(): void {
		$this->actAsAdmin();
		$this->setOption( 'business_timezone', 'America/New_York' );
		$ranges = [
			[
				'start' => '09:00:00',
				'end'   => '17:00:00',
			],
		];
		$this->setOption(
			'availability',
			wp_json_encode(
				[
					'monday'  => $ranges,
					'tuesday' => $ranges,
					'friday'  => [],
				]
			)
		);

		foreach ( [ 'A', 'B', 'C', 'D' ] as $name ) {
			$this->createBookingType( [ 'name' => $name ] );
		}
		$this->createBookingType(
			[
				'name'   => 'Hidden',
				'active' => false,
			]
		);

		$data = $this->setup_();

		$this->assertSame(
			[
				'weekdays' => 2,
				'timezone' => 'America/New_York',
			],
			$data['hours']
		);
		$this->assertSame( 5, $data['services']['total_count'] );
		$this->assertSame( 4, $data['services']['active_count'] );
		$this->assertSame( [ 'A', 'B', 'C' ], array_column( $data['services']['preview'], 'name' ) );
		$this->assertSame( [ 'id', 'name', 'duration', 'price' ], array_keys( $data['services']['preview'][0] ) );
	}

	public function test_reading_never_creates_a_page_and_the_edit_link_is_permission_checked(): void {
		$this->actAsAdmin();
		$before = $this->pageCount();

		$this->assertNull( $this->setup_()['booking_page'] );
		$this->assertNull( $this->setup_()['booking_page'] );
		$this->assertSame( $before, $this->pageCount() );

		$id   = self::factory()->post->create(
			[
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_title'   => 'Book',
				'post_content' => '[solo-booking]',
			]
		);
		$page = $this->setup_()['booking_page'];

		$this->assertSame( $id, $page['id'] );
		$this->assertSame( 'Book', $page['title'] );
		$this->assertSame( get_permalink( $id ), $page['url'] );
		$this->assertStringContainsString( 'post=' . $id, $page['edit_url'] );

		$user = wp_get_current_user();
		foreach ( [ 'edit_pages', 'edit_others_pages', 'edit_published_pages' ] as $cap ) {
			$user->add_cap( $cap, false );
		}
		$this->assertNull( $this->setup_()['booking_page']['edit_url'] );
	}

	public function test_a_trashed_page_is_gone(): void {
		$this->actAsAdmin();
		$id = self::factory()->post->create(
			[
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_content' => '[solo-booking]',
			]
		);
		$this->assertTrue( $this->setup_()['has_booking_page'] );

		wp_trash_post( $id );
		$data = $this->setup_();

		$this->assertFalse( $data['has_booking_page'] );
		$this->assertNull( $data['booking_page'] );
	}

	public function test_publishing_reports_created_then_reuses(): void {
		$this->actAsAdmin();

		$first  = $this->dispatch( 'POST', '/setup/booking_page' )->get_data()['data'];
		$second = $this->dispatch( 'POST', '/setup/booking_page' )->get_data()['data'];

		$this->assertTrue( $first['created'] );
		$this->assertFalse( $second['created'] );
		$this->assertSame( $first['id'], $second['id'] );
		$this->assertSame( [ 'created', 'id', 'title', 'url', 'edit_url' ], array_keys( $first ) );
		$this->assertSame( $first['id'], $this->setup_()['booking_page']['id'] );
	}

	public function test_the_page_title_is_returned_decoded(): void {
		$this->actAsAdmin();
		$id = wp_insert_post(
			[
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_title'   => "Tom's Book & Pay",
				'post_content' => '[solo-booking]',
			]
		);
		Option::set( 'booking_page_id', (string) $id );

		$this->assertSame( 'Tom’s Book & Pay', $this->setup_()['booking_page']['title'] );
	}

	public function test_an_existing_unrecorded_page_is_reused_not_duplicated(): void {
		$this->actAsAdmin();
		$id     = self::factory()->post->create(
			[
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_content' => '[solo-booking]',
			]
		);
		$before = $this->pageCount();

		$data = $this->dispatch( 'POST', '/setup/booking_page' )->get_data()['data'];

		$this->assertFalse( $data['created'] );
		$this->assertSame( $id, $data['id'] );
		$this->assertSame( $before, $this->pageCount() );
	}

	public function test_a_failed_insert_records_nothing(): void {
		$this->actAsAdmin();
		add_filter( 'wp_insert_post_empty_content', '__return_true' );

		$response = $this->dispatch( 'POST', '/setup/booking_page' );

		remove_filter( 'wp_insert_post_empty_content', '__return_true' );
		$this->assertSame( 500, $response->get_status() );
		$this->assertNull( Option::get( 'booking_page_id' ) );
		$this->assertNull( $this->setup_()['booking_page'] );
	}
}
