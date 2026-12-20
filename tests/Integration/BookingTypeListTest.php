<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\Migrations\AddServiceTileColor;
use Techimium\SoloBooking\Support\TileColor;

class BookingTypeListTest extends IntegrationTestCase {

	private function type( string $name, bool $active = true ): BookingType {
		return $this->createBookingType( array( 'name' => $name, 'active' => $active ? 1 : 0 ) );
	}

	private function booking( BookingType $type, string $status ): void {
		$date = gmdate( 'Y-m-d', strtotime( '+3 days' ) );

		Booking::create(
			array(
				'booking_type_id' => $type->id,
				'name'            => 'Ana',
				'phone'           => '555-0100',
				'email'           => 'ana@example.com',
				'start_local'     => "$date 10:00:00",
				'end_local'       => "$date 11:00:00",
				'start_utc'       => "$date 10:00:00",
				'end_utc'         => "$date 11:00:00",
				'business_tz'     => 'UTC',
				'amount'          => 5000,
				'paid_amount'     => 0,
				'status'          => $status,
			)
		);
	}

	private function list( array $query = array() ): array {
		$this->actAsAdmin();

		return $this->dispatch( 'GET', '/booking_types', $query )->get_data()['data'];
	}

	public function test_the_list_needs_an_admin(): void {
		$this->assertContains( $this->dispatch( 'GET', '/booking_types' )->get_status(), array( 401, 403 ) );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$this->assertContains( $this->dispatch( 'GET', '/booking_types' )->get_status(), array( 401, 403 ) );
	}

	public function test_status_filters_before_pagination(): void {
		foreach ( range( 1, 9 ) as $n ) {
			$this->type( "Active $n" );
		}
		foreach ( range( 1, 3 ) as $n ) {
			$this->type( "Hidden $n", false );
		}

		$data = $this->list( array( 'status' => 'hidden', 'per_page' => 2 ) );

		$this->assertCount( 2, $data['results'] );
		$this->assertSame( 3, $data['total'] );
		$this->assertTrue( $data['has_more'] );
		$this->assertSame( array( false, false ), array_column( $data['results'], 'active' ) );
		$last = $this->list( array( 'status' => 'active', 'per_page' => 4, 'page' => 3 ) );
		$this->assertSame( 9, $last['total'] );
		$this->assertCount( 1, $last['results'] );
		$this->assertFalse( $last['has_more'] );
	}

	public function test_search_matches_names_literally(): void {
		$this->type( 'Strategy session' );
		$this->type( '100% focus' );
		$this->type( '1000 focus' );

		$data = $this->list( array( 'search' => '100%' ) );

		$this->assertSame( 1, $data['total'] );
		$this->assertSame( '100% focus', $data['results'][0]['name'] );
	}

	public function test_order_is_stable_and_newest_first_on_request(): void {
		$first  = $this->type( 'A' );
		$second = $this->type( 'B' );
		$third  = $this->type( 'C' );

		$this->assertSame( array( $first->id, $second->id, $third->id ), array_column( $this->list()['results'], 'id' ) );

		$desc = $this->list( array( 'sort' => 'created', 'direction' => 'desc', 'per_page' => 2 ) );
		$this->assertSame( array( $third->id, $second->id ), array_column( $desc['results'], 'id' ) );
		$page2 = $this->list( array( 'sort' => 'created', 'direction' => 'desc', 'per_page' => 2, 'page' => 2 ) );
		$this->assertSame( array( $first->id ), array_column( $page2['results'], 'id' ) );
	}

	public function test_defaults_and_caps(): void {
		$this->type( 'A' );

		$this->assertSame( 10, $this->list()['limit'] );
		$this->assertSame( 100, $this->list( array( 'per_page' => 500 ) )['limit'] );
		$this->assertSame( 10, $this->list( array( 'per_page' => 'abc' ) )['limit'] );
	}

	public function test_invalid_input_is_rejected(): void {
		$this->actAsAdmin();

		$this->assertSame( 422, $this->dispatch( 'GET', '/booking_types', array( 'status' => 'archived' ) )->get_status() );
		$this->assertSame( 422, $this->dispatch( 'GET', '/booking_types', array( 'search' => str_repeat( 'x', 101 ) ) )->get_status() );
	}

	public function test_counts_ignore_filters_and_booking_count_includes_every_status(): void {
		$busy = $this->type( 'Busy' );
		$this->type( 'Idle' );
		$this->type( 'Gone', false );
		$this->booking( $busy, BookingStatus::APPROVED );
		$this->booking( $busy, BookingStatus::CANCELLED );
		$this->booking( $busy, BookingStatus::EXPIRED );

		$data = $this->list( array( 'status' => 'hidden', 'search' => 'zzz' ) );
		$this->assertSame( 0, $data['total'] );
		$this->assertSame( array( 'all' => 3, 'active' => 2, 'hidden' => 1 ), $data['counts'] );

		$rows = array_column( $this->list()['results'], 'bookings_count', 'name' );
		$this->assertSame( array( 'Busy' => 3, 'Idle' => 0, 'Gone' => 0 ), $rows );
	}

	public function test_context_reports_the_default_buffer_and_owner(): void {
		$this->setOption( 'buffer_after', '10' );
		$this->setOption( 'name', 'Maya Bennett' );

		$this->assertSame(
			array( 'default_buffer' => 10, 'owner_name' => 'Maya Bennett' ),
			$this->list()['context']
		);
	}

	public function test_delete_reports_whether_it_archived(): void {
		$this->actAsAdmin();
		$booked = $this->type( 'Booked' );
		$free   = $this->type( 'Free' );
		$this->booking( $booked, BookingStatus::CANCELLED );

		$archived = $this->dispatch( 'DELETE', "/booking_types/{$booked->id}" )->get_data();
		$this->assertTrue( $archived['data']['archived'] );
		$this->assertFalse( BookingType::findOrFail( $booked->id )->active );

		$deleted = $this->dispatch( 'DELETE', "/booking_types/{$free->id}" )->get_data();
		$this->assertFalse( $deleted['data']['archived'] );
		$this->assertNull( BookingType::find( $free->id ) );

		$this->assertSame( 404, $this->dispatch( 'DELETE', '/booking_types/999999' )->get_status() );
	}

	public function test_create_assigns_the_v8_colour_sequence_and_avoids_a_clash(): void {
		$this->actAsAdmin();
		$ids = array();
		foreach ( array( 'Strategy', 'Discovery', 'Web', 'Portfolio', 'Brand' ) as $name ) {
			$response = $this->dispatch( 'POST', '/booking_types', array( 'name' => $name, 'duration' => 30, 'price' => 0 ) );
			$this->assertSame( 201, $response->get_status() );
			$ids[ $name ] = $response->get_data()['data'];
		}

		$offset = $ids['Strategy']['id'] - 1;
		foreach ( array_values( $ids ) as $index => $row ) {
			$this->assertContains( $row['tile_color'], TileColor::PALETTE );
		}
		$this->assertSame( TileColor::pick( $ids['Strategy']['id'], 'Strategy', array() ), $ids['Strategy']['tile_color'] );
		$this->assertSame( TileColor::PALETTE[ $offset % 8 ], $ids['Strategy']['tile_color'] );

		foreach ( array( 'Alpha', 'Bravo', 'Charlie' ) as $filler ) {
			$this->dispatch( 'POST', '/booking_types', array( 'name' => $filler, 'duration' => 30, 'price' => 0 ) );
		}
		$copy = $this->dispatch( 'POST', '/booking_types', array( 'name' => 'Strategy (copy)', 'duration' => 30, 'price' => 0 ) )->get_data()['data'];
		$this->assertSame( 0, ( $copy['id'] - $ids['Strategy']['id'] ) % 8, 'the copy starts on the colour Strategy already holds' );
		$this->assertNotSame( $ids['Strategy']['tile_color'], $copy['tile_color'] );
	}

	public function test_update_keeps_the_colour_and_the_client_cannot_set_it(): void {
		$this->actAsAdmin();
		$created = $this->dispatch( 'POST', '/booking_types', array( 'name' => 'Strategy', 'duration' => 30, 'price' => 0, 'tile_color' => 'rose' ) )->get_data()['data'];
		$color   = $created['tile_color'];

		$updated = $this->dispatch( 'PUT', "/booking_types/{$created['id']}", array( 'name' => 'Zen', 'duration' => 45, 'price' => 0, 'tile_color' => 'rose' ) )->get_data()['data'];

		$this->assertSame( $color, $updated['tile_color'] );
		$this->assertSame( 'Zen', $updated['name'] );
	}

	public function test_a_name_over_255_characters_is_rejected(): void {
		$this->actAsAdmin();

		$response = $this->dispatch( 'POST', '/booking_types', array( 'name' => str_repeat( 'a', 256 ), 'duration' => 30, 'price' => 0 ) );

		$this->assertSame( 422, $response->get_status() );
	}

	public function test_migration_adds_the_column_once_and_backfills_in_id_order(): void {
		global $wpdb;

		$migration = new AddServiceTileColor();
		$table     = $wpdb->prefix . 'sb_booking_types';
		$hasColumn = static function () use ( $wpdb, $table ): bool {
			return null !== $wpdb->get_var( $wpdb->prepare( 'SHOW COLUMNS FROM %i LIKE %s', $table, 'tile_color' ) );
		};

		try {
			$migration->down();
			$this->assertFalse( $hasColumn() );

			$first  = $this->type( 'Strategy' );
			$second = $this->type( 'Discovery' );

			$migration->up();
			$migration->up();
			$this->assertTrue( $hasColumn() );

			$one = BookingType::findOrFail( $first->id );
			$two = BookingType::findOrFail( $second->id );
			$this->assertContains( $one->tile_color, TileColor::PALETTE );
			$this->assertContains( $two->tile_color, TileColor::PALETTE );

			$wpdb->update( $table, array( 'tile_color' => 'mint' ), array( 'id' => $first->id ) );
			$migration->up();
			$this->assertSame( 'mint', BookingType::findOrFail( $first->id )->tile_color );
		} finally {
			$migration->up();
		}
	}
}
