<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\ScheduleException;

class BookingScheduleTest extends IntegrationTestCase {

	private const MONDAY = '2030-03-04';

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->setOption(
			'availability',
			wp_json_encode(
				[
					'monday'    => [
						[
							'start' => '09:00:00',
							'end'   => '17:00:00',
						],
					],
					'tuesday'   => [
						[
							'start' => '09:00:00',
							'end'   => '17:00:00',
						],
					],
					'wednesday' => [
						[
							'start' => '09:00:00',
							'end'   => '17:00:00',
						],
					],
					'thursday'  => [],
				]
			)
		);
	}

	private function schedule( string $from, string $to, int $status = 200 ): array {
		$this->actAsAdmin();
		$response = $this->dispatch(
			'GET',
			'/bookings/schedule',
			[
				'from' => $from,
				'to'   => $to,
			]
		);
		$this->assertSame( $status, $response->get_status(), wp_json_encode( $response->get_data() ) );

		return $response->get_data()['data'] ?? [];
	}

	private function booking( object $type, string $startUtc, string $endUtc, string $status = BookingStatus::APPROVED, array $local = [] ): Booking {
		return $this->storeBooking(
			[
				'booking_type_id' => $type->id,
				'name'            => 'Client ' . $startUtc,
				'phone'           => '555',
				'email'           => 'c@example.com',
				'amount'          => 0,
				'start_local'     => $local[0] ?? $startUtc,
				'end_local'       => $local[1] ?? $endUtc,
				'start_utc'       => $startUtc,
				'end_utc'         => $endUtc,
				'business_tz'     => 'UTC',
				'status'          => $status,
			]
		);
	}

	public function test_only_slot_holding_bookings_in_the_range_are_listed_in_start_order(): void {
		$type     = $this->createBookingType( [ 'buffer_time' => 15 ] );
		$statuses = [ BookingStatus::APPROVED, BookingStatus::PENDING ];
		for ( $i = 0; $i < 12; $i++ ) {
			$day = gmdate( 'Y-m-d', strtotime( self::MONDAY . ' +' . ( $i % 6 ) . ' days' ) );
			$this->booking( $type, sprintf( '%s %02d:00:00', $day, 9 + intdiv( $i, 6 ) * 2 ), sprintf( '%s %02d:00:00', $day, 10 + intdiv( $i, 6 ) * 2 ), $statuses[ $i % 2 ] );
		}
		$this->booking( $type, self::MONDAY . ' 13:00:00', self::MONDAY . ' 14:00:00', BookingStatus::CANCELLED );
		$this->booking( $type, self::MONDAY . ' 15:00:00', self::MONDAY . ' 16:00:00', BookingStatus::EXPIRED );
		$this->booking( $type, '2030-03-11 09:00:00', '2030-03-11 10:00:00' );

		$data = $this->schedule( self::MONDAY, '2030-03-10' );

		$this->assertCount( 12, $data['bookings'] );
		$starts = array_column( $data['bookings'], 'start_local' );
		$sorted = $starts;
		sort( $sorted );
		$this->assertSame( $sorted, $starts );
		$this->assertSame( 60, $data['bookings'][0]['duration_minutes'] );
		$this->assertSame( 15, $data['bookings'][0]['buffer_minutes'] );
		$this->assertSame( 'Consultation', $data['bookings'][0]['service'] );
		$this->assertCount( 7, $data['days'] );
		$this->assertSame( self::MONDAY, $data['from'] );
	}

	public function test_duration_comes_from_the_stored_instants_across_a_dst_change(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$type = $this->createBookingType();
		// 01:30 to 03:30 local on 2030-03-10 spans the spring-forward hour: one real hour.
		$this->booking( $type, '2030-03-10 06:30:00', '2030-03-10 07:30:00', BookingStatus::APPROVED, [ '2030-03-10 01:30:00', '2030-03-10 03:30:00' ] );

		$data = $this->schedule( self::MONDAY, '2030-03-10' );

		$this->assertSame( 60, $data['bookings'][0]['duration_minutes'] );
	}

	public function test_buffer_falls_back_to_the_global_default(): void {
		$this->setOption( 'buffer_after', '20' );
		$own  = $this->createBookingType( [ 'buffer_time' => 5 ] );
		$none = $this->createBookingType( [ 'name' => 'No buffer' ] );
		$this->booking( $own, self::MONDAY . ' 09:00:00', self::MONDAY . ' 10:00:00' );
		$this->booking( $none, self::MONDAY . ' 11:00:00', self::MONDAY . ' 12:00:00' );

		$data = $this->schedule( self::MONDAY, self::MONDAY );

		$this->assertSame( [ 5, 20 ], array_column( $data['bookings'], 'buffer_minutes' ) );
	}

	public function test_days_carry_weekly_custom_and_time_off_windows(): void {
		ScheduleException::create(
			[
				'type'      => 'block',
				'start_utc' => self::MONDAY . ' 12:00:00',
				'end_utc'   => self::MONDAY . ' 13:00:00',
				'source'    => 'manual',
			]
		);
		ScheduleException::create(
			[
				'type'      => 'open',
				'start_utc' => '2030-03-07 10:00:00',
				'end_utc'   => '2030-03-07 12:00:00',
				'source'    => 'manual',
			]
		);

		$days = array_column( $this->schedule( self::MONDAY, '2030-03-08' )['days'], 'windows', 'date' );

		$this->assertSame( [ [ '09:00', '12:00' ], [ '13:00', '17:00' ] ], $days[ self::MONDAY ] );
		$this->assertSame( [ [ '09:00', '17:00' ] ], $days['2030-03-05'] );
		$this->assertSame( [ [ '10:00', '12:00' ] ], $days['2030-03-07'] );
		$this->assertSame( [], $days['2030-03-08'] );
	}

	public function test_a_long_or_reversed_span_is_rejected(): void {
		$this->schedule( self::MONDAY, '2030-04-15', 422 );
		$this->schedule( self::MONDAY, '2030-03-01', 422 );
		$this->schedule( 'monday', '2030-03-01', 422 );
		$this->assertCount( 42, $this->schedule( self::MONDAY, '2030-04-14' )['days'] );
	}

	public function test_visitors_are_refused(): void {
		wp_set_current_user( 0 );

		$this->assertContains(
			$this->dispatch(
				'GET',
				'/bookings/schedule',
				[
					'from' => self::MONDAY,
					'to'   => self::MONDAY,
				]
			)->get_status(),
			[ 401, 403 ]
		);
	}
}
