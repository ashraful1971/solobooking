<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Services\Dashboard\DashboardService;
use function Techimium\SoloBooking\app;

class DashboardCalendarTest extends DashboardTestCase {

	private function get( string $path, array $params = [] ) {
		$this->actAsAdmin();

		return $this->dispatch( 'GET', $path, $params );
	}

	public function test_counts_are_per_local_day_and_zero_filled(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$this->bookingAt( '2026-12-15 15:00:00', '2026-12-15 16:00:00', [ 'business_tz' => 'America/New_York' ] );
		$this->bookingAt( '2026-12-16 02:00:00', '2026-12-16 03:00:00', [ 'business_tz' => 'America/New_York' ] );
		$this->bookingAt( '2026-12-15 17:00:00', '2026-12-15 18:00:00', [ 'status' => BookingStatus::CANCELLED ] );

		$calendar = app( DashboardService::class )->calendar( '2026-12-14', '2026-12-16' );

		$this->assertSame( [ '2026-12-14', '2026-12-15', '2026-12-16' ], array_keys( $calendar['days'] ) );
		$this->assertSame( [ 0, 2, 0 ], array_column( $calendar['days'], 'bookings' ) );
		$this->assertArrayHasKey( 'hours', $calendar['days']['2026-12-14'] );
	}

	public function test_range_validation(): void {
		$this->assertSame(
			200,
			$this->get(
				'/dashboard/calendar',
				[
					'from' => '2026-12-01',
					'to'   => '2026-12-31',
				]
			)->get_status()
		);
		$this->assertSame(
			200,
			$this->get(
				'/dashboard/calendar',
				[
					'from' => '2026-12-01',
					'to'   => '2027-01-11',
				]
			)->get_status()
		);
		$this->assertSame(
			422,
			$this->get(
				'/dashboard/calendar',
				[
					'from' => '2026-12-01',
					'to'   => '2027-01-12',
				]
			)->get_status()
		);
		$this->assertSame(
			422,
			$this->get(
				'/dashboard/calendar',
				[
					'from' => '2026-12-05',
					'to'   => '2026-12-01',
				]
			)->get_status()
		);
		$this->assertSame(
			422,
			$this->get(
				'/dashboard/calendar',
				[
					'from' => 'nope',
					'to'   => '2026-12-01',
				]
			)->get_status()
		);
		$this->assertSame( 422, $this->get( '/dashboard/calendar' )->get_status() );
	}

	public function test_day_lists_that_days_bookings_in_time_order(): void {
		$this->bookingAt( '2026-12-15 14:00:00', '2026-12-15 15:00:00', [ 'name' => 'Late' ] );
		$this->bookingAt( '2026-12-15 09:00:00', '2026-12-15 10:00:00', [ 'name' => 'Early' ] );
		$this->bookingAt( '2026-12-16 09:00:00', '2026-12-16 10:00:00', [ 'name' => 'Other day' ] );
		$this->bookingAt( '2026-12-15 11:00:00', '2026-12-15 12:00:00', [ 'status' => BookingStatus::EXPIRED ] );

		$day = $this->get( '/dashboard/day', [ 'date' => '2026-12-15' ] )->get_data()['data'];

		$this->assertSame( '2026-12-15', $day['date'] );
		$this->assertSame( [ 'Early', 'Late' ], array_column( $day['bookings'], 'name' ) );
	}

	public function test_day_rejects_a_bad_date(): void {
		$this->assertSame( 422, $this->get( '/dashboard/day', [ 'date' => '2026-02-30' ] )->get_status() );
		$this->assertSame( 422, $this->get( '/dashboard/day' )->get_status() );
	}

	public function test_non_admins_are_forbidden(): void {
		wp_set_current_user( 0 );

		$this->assertSame(
			403,
			$this->dispatch(
				'GET',
				'/dashboard/calendar',
				[
					'from' => '2026-12-01',
					'to'   => '2026-12-02',
				]
			)->get_status()
		);
		$this->assertSame( 403, $this->dispatch( 'GET', '/dashboard/day', [ 'date' => '2026-12-01' ] )->get_status() );
	}
}
