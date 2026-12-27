<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\ExceptionType;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\ScheduleException;

class TimezoneChangeTest extends IntegrationTestCase {

	private int $year;

	public function set_up() {
		parent::set_up();
		$this->actAsAdmin();
		$this->setOption( 'business_timezone', 'America/New_York' );
		$this->year = (int) gmdate( 'Y' ) + 1;
	}

	private function booking( string $startUtc, string $startLocal ): Booking {
		$end = static fn ( string $time ) => gmdate( 'Y-m-d H:i:s', strtotime( "$time UTC" ) + HOUR_IN_SECONDS );

		return $this->storeBooking(
			[
				'booking_type_id' => $this->createBookingType()->id,
				'name'            => 'Jane',
				'phone'           => '1',
				'email'           => 'jane@example.com',
				'start_local'     => $startLocal,
				'end_local'       => $end( $startLocal ),
				'start_utc'       => $startUtc,
				'end_utc'         => $end( $startUtc ),
				'business_tz'     => 'America/New_York',
				'amount'          => 5000,
				'status'          => BookingStatus::APPROVED,
			]
		);
	}

	private function timeOff( string $startUtc, string $endUtc, string $type = ExceptionType::BLOCK ): ScheduleException {
		return ScheduleException::create(
			[
				'type'      => $type,
				'start_utc' => $startUtc,
				'end_utc'   => $endUtc,
			]
		);
	}

	private function moveTo( string $timezone ): int {
		return $this->dispatch( 'POST', '/options', [ 'business_timezone' => $timezone ] )->get_status();
	}

	private function utc( int $id ): array {
		$row = ScheduleException::find( $id );

		return [ $row->start_utc, $row->end_utc ];
	}

	public function test_an_upcoming_booking_keeps_its_moment_and_a_past_one_everything(): void {
		$upcoming = $this->booking( "{$this->year}-01-15 20:00:00", "{$this->year}-01-15 15:00:00" );
		$past     = $this->booking( '2020-01-15 20:00:00', '2020-01-15 15:00:00' );

		$this->assertSame( 200, $this->moveTo( 'America/Los_Angeles' ) );

		$moved = Booking::find( $upcoming->id );
		$this->assertSame( "{$this->year}-01-15 20:00:00", $moved->start_utc );
		$this->assertSame( [ "{$this->year}-01-15 12:00:00", "{$this->year}-01-15 13:00:00", 'America/Los_Angeles' ], [ $moved->start_local, $moved->end_local, $moved->business_tz ] );
		$kept = Booking::find( $past->id );
		$this->assertSame( [ '2020-01-15 15:00:00', 'America/New_York' ], [ $kept->start_local, $kept->business_tz ] );
	}

	public function test_time_off_and_custom_hours_keep_their_date_and_hours(): void {
		$christmas = $this->timeOff( "{$this->year}-12-25 05:00:00", "{$this->year}-12-26 05:00:00" );
		$summer    = $this->timeOff( "{$this->year}-07-01 14:00:00", "{$this->year}-07-01 16:00:00", ExceptionType::OPEN );
		$past      = $this->timeOff( '2020-12-25 05:00:00', '2020-12-26 05:00:00' );

		$this->moveTo( 'Europe/Berlin' );

		$this->assertSame( [ "{$this->year}-12-24 23:00:00", "{$this->year}-12-25 23:00:00" ], $this->utc( $christmas->id ) );
		$this->assertSame( [ "{$this->year}-07-01 08:00:00", "{$this->year}-07-01 10:00:00" ], $this->utc( $summer->id ) );
		$this->assertSame( [ '2020-12-25 05:00:00', '2020-12-26 05:00:00' ], $this->utc( $past->id ) );
	}

	public function test_time_off_that_starts_in_the_hour_spring_skips_begins_right_after_it(): void {
		// Berlin has no 02:30 on the last Sunday of March; New York does.
		$sunday = gmdate( 'Y-m-d', strtotime( "last sunday of march {$this->year} UTC" ) );
		$off    = $this->timeOff( "$sunday 06:30:00", "$sunday 10:00:00" );

		$this->moveTo( 'Europe/Berlin' );

		$this->assertSame( [ "$sunday 01:30:00", "$sunday 04:00:00" ], $this->utc( $off->id ) );
	}

	public function test_the_picker_does_not_offer_the_moved_time(): void {
		$day     = $this->futureDate( 10 );
		$booking = $this->booking( "$day 20:00:00", ( new \DateTimeImmutable( "$day 20:00:00 UTC" ) )->setTimezone( new \DateTimeZone( 'America/New_York' ) )->format( 'Y-m-d H:i:s' ) );
		$slots   = function () use ( $booking, $day ): array {
			$query = [
				'booking_type_id' => $booking->booking_type_id,
				'month'           => substr( $day, 0, 7 ),
			];

			return $this->dispatch( 'GET', '/admin/slots', $query )->get_data()['data'][ $day ] ?? [];
		};
		$taken   = static function ( string $timezone ) use ( $day ): string {
			$start = ( new \DateTimeImmutable( "$day 20:00:00 UTC" ) )->setTimezone( new \DateTimeZone( $timezone ) );

			return $start->format( 'H:i:s' ) . '-' . $start->modify( '+1 hour' )->format( 'H:i:s' );
		};
		$this->assertNotContains( $taken( 'America/New_York' ), $slots() );

		$this->moveTo( 'America/Los_Angeles' );

		$this->assertNotEmpty( $slots() );
		$this->assertNotContains( $taken( 'America/Los_Angeles' ), $slots() );
		$this->assertContains( $taken( 'America/New_York' ), $slots(), 'the old local time is free now' );
	}

	public function test_a_failed_update_leaves_the_setting_and_every_time_as_they_were(): void {
		$booking = $this->booking( "{$this->year}-01-15 20:00:00", "{$this->year}-01-15 15:00:00" );
		$off     = $this->timeOff( "{$this->year}-12-25 05:00:00", "{$this->year}-12-26 05:00:00" );
		$GLOBALS['wpdb']->query( 'COMMIT' ); // The test's own transaction would swallow the rollback.
		$break = static fn ( string $sql ) => strpos( $sql, 'UPDATE' ) === 0 && strpos( $sql, 'sb_schedule_exceptions' ) !== false ? 'UPDATE no_such_table SET a = 1' : $sql;
		add_filter( 'query', $break );
		$GLOBALS['wpdb']->suppress_errors( true );

		$status = $this->moveTo( 'America/Los_Angeles' );

		remove_filter( 'query', $break );
		$GLOBALS['wpdb']->suppress_errors( false );
		Option::written();

		$this->assertSame( 500, $status );
		$this->assertSame( 'America/New_York', Option::get( 'business_timezone' ) );
		$this->assertSame( "{$this->year}-01-15 15:00:00", Booking::find( $booking->id )->start_local );
		$this->assertSame( "{$this->year}-12-25 05:00:00", $this->utc( $off->id )[0] );
	}

	public function test_saving_the_same_or_an_unknown_timezone_moves_nothing(): void {
		$off = $this->timeOff( "{$this->year}-12-25 05:00:00", "{$this->year}-12-26 05:00:00" );

		$this->assertSame( 200, $this->moveTo( 'America/New_York' ) );
		$this->assertSame( 422, $this->moveTo( 'Mars/Olympus' ) );

		$this->assertSame( 'America/New_York', Option::get( 'business_timezone' ) );
		$this->assertSame( "{$this->year}-12-25 05:00:00", $this->utc( $off->id )[0] );
	}
}
