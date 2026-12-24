<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use function Techimium\SoloBooking\app;

class AdminSlotsTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
	}

	private function slots( array $query ): array {
		$response = $this->dispatch( 'GET', '/admin/slots', $query );
		$this->assertSame( 200, $response->get_status() );

		return $response->get_data()['data'];
	}

	private function book( object $type, string $date, string $time ): int {
		return $this->bookAsAdmin(
			[
				'booking_type_id' => $type->id,
				'name'            => 'Taken',
				'phone'           => '555',
				'email'           => 'taken@example.com',
				'date'            => $date,
				'start_time'      => $time,
			]
		)->id;
	}

	public function test_excluding_the_edited_booking_offers_its_own_times_without_touching_the_normal_cache(): void {
		$this->actAsAdmin();
		$type  = $this->createBookingType();
		$date  = $this->futureDate();
		$month = substr( $date, 0, 7 );
		$id    = $this->book( $type, $date, '10:00:00-11:00:00' );

		$plain = $this->slots(
			[
				'booking_type_id' => $type->id,
				'month'           => $month,
			]
		);
		$this->assertNotContains( '10:00:00-11:00:00', $plain[ $date ] ?? [] );

		$excluded = $this->slots(
			[
				'booking_type_id'    => $type->id,
				'month'              => $month,
				'exclude_booking_id' => $id,
			]
		);
		$this->assertContains( '10:00:00-11:00:00', $excluded[ $date ] );

		$again = $this->slots(
			[
				'booking_type_id' => $type->id,
				'month'           => $month,
			]
		);
		$this->assertNotContains( '10:00:00-11:00:00', $again[ $date ] ?? [] );
	}

	public function test_next_available_day_skips_a_closed_day_and_stops_at_the_booking_window(): void {
		$this->actAsAdmin();
		$type  = $this->createBookingType();
		$after = $this->futureDate( 2 );
		$skip  = strtolower( gmdate( 'l', strtotime( $this->futureDate( 3 ) ) ) );
		$days  = [ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ];
		$hours = [];
		foreach ( $days as $day ) {
			$hours[ $day ] = $day === $skip ? [] : [
				[
					'start' => '09:00:00',
					'end'   => '17:00:00',
				],
			];
		}
		$this->setOption( 'availability', wp_json_encode( $hours ) );

		$next = $this->dispatch(
			'GET',
			'/admin/slots/next',
			[
				'booking_type_id' => $type->id,
				'after'           => $after,
			]
		);
		$this->assertSame( 200, $next->get_status() );
		$this->assertSame( $this->futureDate( 4 ), $next->get_data()['data']['date'] );

		$this->setOption( 'max_advance', '5' );
		$last = $this->dispatch(
			'GET',
			'/admin/slots/next',
			[
				'booking_type_id' => $type->id,
				'after'           => $this->futureDate( 10 ),
			]
		);
		$this->assertNull( $last->get_data()['data']['date'] );
	}

	public function test_next_available_day_respects_the_excluded_booking(): void {
		$this->actAsAdmin();
		$type = $this->createBookingType( [ 'duration' => 480 ] );
		$this->setOption(
			'availability',
			wp_json_encode(
				array_fill_keys(
					[ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ],
					[
						[
							'start' => '09:00:00',
							'end'   => '17:00:00',
						],
					]
				)
			)
		);
		$date = $this->futureDate( 3 );
		$id   = $this->book( $type, $date, '09:00:00-17:00:00' );

		$query = [
			'booking_type_id' => $type->id,
			'after'           => $this->futureDate( 2 ),
		];
		$this->assertSame( $this->futureDate( 4 ), $this->dispatch( 'GET', '/admin/slots/next', $query )->get_data()['data']['date'] );
		$this->assertSame( $date, $this->dispatch( 'GET', '/admin/slots/next', array_merge( $query, [ 'exclude_booking_id' => $id ] ) )->get_data()['data']['date'] );
	}

	public function test_unknown_service_is_404_and_bad_input_422(): void {
		$this->actAsAdmin();

		$this->assertSame(
			404,
			$this->dispatch(
				'GET',
				'/admin/slots/next',
				[
					'booking_type_id' => 9999,
					'after'           => '2030-01-01',
				]
			)->get_status()
		);
		$this->assertSame(
			422,
			$this->dispatch(
				'GET',
				'/admin/slots/next',
				[
					'booking_type_id' => 1,
					'after'           => 'soon',
				]
			)->get_status()
		);
	}

	public function test_visitors_are_refused(): void {
		$type = $this->createBookingType();
		wp_set_current_user( 0 );

		$this->assertContains(
			$this->dispatch(
				'GET',
				'/admin/slots/next',
				[
					'booking_type_id' => $type->id,
					'after'           => '2030-01-01',
				]
			)->get_status(),
			[ 401, 403 ]
		);
		$this->assertContains(
			$this->dispatch(
				'GET',
				'/admin/slots',
				[
					'booking_type_id'    => $type->id,
					'exclude_booking_id' => 1,
				]
			)->get_status(),
			[ 401, 403 ]
		);
	}
}
