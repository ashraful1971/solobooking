<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\Core\Exceptions\ApiExceptionHandler;
use Techimium\SoloBooking\Core\Exceptions\ModelNotFoundException;

class ModelTest extends IntegrationTestCase {

	private function booking( BookingType $type, array $overrides = [] ): Booking {
		$date = $this->futureDate();

		return $this->storeBooking(
			array_merge(
				[
					'booking_type_id' => $type->id,
					'name'            => 'Jane',
					'phone'           => '1',
					'email'           => 'jane@example.com',
					'start_local'     => "$date 10:00:00",
					'end_local'       => "$date 11:00:00",
					'start_utc'       => "$date 10:00:00",
					'end_utc'         => "$date 11:00:00",
					'business_tz'     => 'UTC',
					'amount'          => 5000,
					'status'          => BookingStatus::PENDING,
				],
				$overrides
			)
		);
	}

	public function test_rows_are_hydrated_into_models_with_typed_properties(): void {
		$type = $this->createBookingType();

		$found = BookingType::find( $type->id );

		$this->assertInstanceOf( BookingType::class, $found );
		$this->assertSame( 5000, $found->price );
		$this->assertSame( 60, $found->duration );
		$this->assertTrue( $found->active );
		$this->assertSame( 'Consultation', $found->name );
		$this->assertNull( $found->missing_column );
	}

	public function test_models_serialize_to_json_with_numbers_as_numbers(): void {
		$booking = $this->booking( $this->createBookingType() );

		$json = json_decode( wp_json_encode( $booking ), true );

		$this->assertSame( $booking->id, $json['id'] );
		$this->assertSame( 5000, $json['amount'] );
		$this->assertNull( $json['cancelled_at'] );
		$this->assertSame( 'pending', $json['status'] );
	}

	public function test_json_columns_are_decoded_and_encoded(): void {
		$payment = $this->storePayment(
			$this->booking( $this->createBookingType() ),
			[
				'amount' => 100,
				'method' => 'stripe',
				'data'   => [ 'id' => 'pi_1' ],
			]
		);

		$this->assertSame( [ 'id' => 'pi_1' ], Payment::find( $payment->id )->data );
	}

	public function test_create_ignores_columns_that_are_not_fillable(): void {
		$type = $this->createBookingType();

		$booking = $this->booking(
			$type,
			[
				'id'         => 999999,
				'created_at' => '2001-01-01 00:00:00',
			]
		);

		$this->assertNotSame( 999999, $booking->id );
		$this->assertNotSame( '2001-01-01 00:00:00', $booking->created_at );
	}

	public function test_update_ignores_columns_that_are_not_fillable(): void {
		$booking = $this->booking( $this->createBookingType() );

		$booking->update(
			[
				'name' => 'Renamed',
				'id'   => 424242,
			]
		);

		$this->assertSame( 'Renamed', Booking::find( $booking->id )->name );
		$this->assertNull( Booking::find( 424242 ) );
	}

	public function test_find_or_fail_throws_and_the_api_maps_it_to_404(): void {
		try {
			Booking::findOrFail( 123456 );
			$this->fail( 'Expected ModelNotFoundException.' );
		} catch ( ModelNotFoundException $e ) {
			$response = ApiExceptionHandler::getResponse( $e );
		}

		$this->assertSame( 404, $response->get_status() );
		$this->assertSame( 'Booking not found.', $response->get_data()['message'] );
	}

	public function test_exists(): void {
		$type = $this->createBookingType();

		$this->assertTrue( BookingType::query()->where( 'id', $type->id )->exists() );
		$this->assertFalse( BookingType::query()->where( 'id', $type->id + 1000 )->exists() );
	}

	public function test_belongs_to_is_eager_loaded_in_one_query(): void {
		global $wpdb;
		$type = $this->createBookingType( [ 'name' => 'Massage' ] );
		$this->booking( $type );
		$this->booking( $type );
		$this->booking( $this->createBookingType( [ 'name' => 'Facial' ] ) );

		$before   = $wpdb->num_queries;
		$bookings = Booking::query()->with( 'bookingType' )->orderBy( 'id', 'ASC' )->get();
		$names    = array_map( static fn ( $booking ) => $booking->bookingType->name, $bookings );

		$this->assertSame( [ 'Massage', 'Massage', 'Facial' ], $names );
		$this->assertSame( 2, $wpdb->num_queries - $before );
		$this->assertSame( 'Massage', json_decode( wp_json_encode( $bookings[0] ), true )['booking_type']['name'] );
	}

	public function test_has_many_is_eager_loaded_and_empty_when_there_are_none(): void {
		$busy = $this->createBookingType();
		$idle = $this->createBookingType( [ 'name' => 'Idle' ] );
		$this->booking( $busy );
		$this->booking( $busy );

		$types = BookingType::query()->with( 'bookings' )->orderBy( 'id', 'ASC' )->get();

		$this->assertCount( 2, $types[0]->bookings );
		$this->assertContainsOnlyInstancesOf( Booking::class, $types[0]->bookings );
		$this->assertSame( [], $types[1]->bookings );
		$this->assertSame( $idle->id, $types[1]->id );
	}

	public function test_a_relation_loads_lazily_when_it_was_not_eager_loaded(): void {
		$booking = $this->booking( $this->createBookingType( [ 'name' => 'Lazy' ] ) );

		$this->assertSame( 'Lazy', Booking::find( $booking->id )->bookingType->name );
	}

	public function test_unknown_relation_is_rejected(): void {
		$this->booking( $this->createBookingType() );

		$this->expectException( \InvalidArgumentException::class );
		Booking::query()->with( 'nope' )->get();
	}

	public function test_search_matches_the_booking_or_its_type_name_and_treats_wildcards_literally(): void {
		$massage = $this->createBookingType( [ 'name' => 'Deep massage' ] );
		$facial  = $this->createBookingType( [ 'name' => 'Facial' ] );
		$byName  = $this->booking( $facial, [ 'name' => 'Mass Effect 100%' ] );
		$byType  = $this->booking( $massage, [ 'name' => 'Bob' ] );
		$this->booking( $facial, [ 'name' => 'Nobody' ] );

		$this->assertEqualsCanonicalizing( [ $byName->id, $byType->id ], Booking::search( 'mass' ) );
		$this->assertSame( [ $byName->id ], Booking::search( '100%' ) );
		$this->assertSame( [], Booking::search( 'zzz' ) );
	}
}
