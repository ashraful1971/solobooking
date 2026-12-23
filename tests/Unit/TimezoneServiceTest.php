<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use DateTimeZone;
use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;

final class TimezoneServiceTest extends TestCase {

	private function service( string $zone ): TimezoneService {
		return new TimezoneService( new DateTimeZone( $zone ) );
	}

	/**
	 * @dataProvider utcProvider
	 */
	public function test_wall_time_converts_to_expected_utc( string $zone, string $date, string $time, string $expectedUtc ): void {
		$utc = $this->service( $zone )->toUtc( $date, $time );

		$this->assertNotNull( $utc );
		$this->assertSame( $expectedUtc, $utc->format( 'Y-m-d H:i:s' ) );
	}

	public function utcProvider(): array {
		return array(
			'NY winter (EST -5)'  => array( 'America/New_York', '2024-01-15', '09:00:00', '2024-01-15 14:00:00' ),
			'NY summer (EDT -4)'  => array( 'America/New_York', '2024-07-15', '09:00:00', '2024-07-15 13:00:00' ),
			'Sydney summer (+11)' => array( 'Australia/Sydney', '2024-01-15', '09:00:00', '2024-01-14 22:00:00' ),
			'Kolkata (+5:30)'     => array( 'Asia/Kolkata', '2024-06-15', '09:00:00', '2024-06-15 03:30:00' ),
			'UTC'                 => array( 'UTC', '2024-06-15', '09:00:00', '2024-06-15 09:00:00' ),
		);
	}

	/**
	 * @dataProvider gapProvider
	 */
	public function test_non_existent_dst_gap_time_is_rejected( string $zone, string $date, string $time ): void {
		$this->assertNull( $this->service( $zone )->parseWallTime( $date, $time ) );
		$this->assertNull( $this->service( $zone )->toUtc( $date, $time ) );
	}

	public function gapProvider(): array {
		return array(
			'NY spring-forward 02:30'     => array( 'America/New_York', '2024-03-10', '02:30:00' ),
			'Sydney spring-forward 02:30' => array( 'Australia/Sydney', '2024-10-06', '02:30:00' ),
		);
	}

	public function test_ambiguous_fall_back_time_is_accepted(): void {
		// 2024-11-03 01:30 occurs twice in New York; it must still resolve to a valid instant.
		$dt = $this->service( 'America/New_York' )->parseWallTime( '2024-11-03', '01:30:00' );

		$this->assertNotNull( $dt );
		$this->assertSame( '2024-11-03 01:30:00', $dt->format( 'Y-m-d H:i:s' ) );
	}

	public function test_valid_time_on_a_dst_day_round_trips(): void {
		$dt = $this->service( 'America/New_York' )->parseWallTime( '2024-03-10', '09:00:00' );

		$this->assertNotNull( $dt );
		$this->assertSame( '2024-03-10 09:00:00', $dt->format( 'Y-m-d H:i:s' ) );
	}

	/**
	 * @dataProvider splitProvider
	 */
	public function test_split_to_local_days( string $zone, string $startUtc, string $endUtc, array $expected ): void {
		$this->assertSame( $expected, $this->service( $zone )->splitToLocalDays( $startUtc, $endUtc ) );
	}

	public function splitProvider(): array {
		return array(
			'same day'                => array(
				'UTC',
				'2024-06-15 14:00:00',
				'2024-06-15 18:00:00',
				array( '2024-06-15' => array( array( '14:00:00', '18:00:00' ) ) ),
			),
			'full day to 24:00'       => array(
				'UTC',
				'2024-06-10 00:00:00',
				'2024-06-11 00:00:00',
				array( '2024-06-10' => array( array( '00:00:00', '24:00:00' ) ) ),
			),
			'spans three days'        => array(
				'UTC',
				'2024-06-10 12:00:00',
				'2024-06-12 06:00:00',
				array(
					'2024-06-10' => array( array( '12:00:00', '24:00:00' ) ),
					'2024-06-11' => array( array( '00:00:00', '24:00:00' ) ),
					'2024-06-12' => array( array( '00:00:00', '06:00:00' ) ),
				),
			),
			'projected into business tz' => array(
				'America/New_York',
				'2024-06-10 04:00:00',
				'2024-06-10 08:00:00',
				array( '2024-06-10' => array( array( '00:00:00', '04:00:00' ) ) ),
			),
		);
	}

	public function test_split_is_empty_for_inverted_interval(): void {
		$this->assertSame(
			array(),
			$this->service( 'UTC' )->splitToLocalDays( '2024-06-10 10:00:00', '2024-06-10 09:00:00' )
		);
	}

	public function test_utc_to_local_in_winter_summer_and_garbage(): void {
		$ny = $this->service( 'America/New_York' );

		$this->assertSame( '2026-12-19 21:00:00', $ny->utcToLocal( '2026-12-20 02:00:00' ) );
		$this->assertSame( '2026-07-19 22:00:00', $ny->utcToLocal( '2026-07-20 02:00:00' ) );
		$this->assertSame( '2026-12-19', $ny->utcToLocal( '2026-12-20 02:00:00', 'Y-m-d' ) );
		$this->assertNull( $ny->utcToLocal( 'not a date' ) );
		$this->assertNull( $ny->utcToLocal( '2026-02-30 10:00:00' ) );
	}
}
