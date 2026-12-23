<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use DateTimeImmutable;
use DateTimeZone;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;

final class PeriodTest extends TestCase {

	private function tz( string $zone ): TimezoneService {
		return new TimezoneService( new DateTimeZone( $zone ) );
	}

	private function utc( string $time ): DateTimeImmutable {
		return new DateTimeImmutable( $time, new DateTimeZone( 'UTC' ) );
	}

	public function test_plain_day(): void {
		$period = Period::between( '2026-12-19', '2026-12-19', $this->tz( 'America/New_York' ) );

		$this->assertSame( array( '2026-12-19 05:00:00', '2026-12-20 05:00:00' ), $period->bounds() );
	}

	public function test_spring_forward_day_is_23_hours(): void {
		$period = Period::between( '2026-03-08', '2026-03-08', $this->tz( 'America/New_York' ) );

		$this->assertSame( '2026-03-08 05:00:00', $period->startUtc() );
		$this->assertSame( '2026-03-09 04:00:00', $period->endUtc() );
		$this->assertSame( 1, $period->dayCount() );
	}

	public function test_fall_back_day_is_25_hours(): void {
		$period = Period::between( '2026-11-01', '2026-11-01', $this->tz( 'America/New_York' ) );

		$this->assertSame( '2026-11-01 04:00:00', $period->startUtc() );
		$this->assertSame( '2026-11-02 05:00:00', $period->endUtc() );
	}

	public function test_zones_far_from_utc(): void {
		$kiritimati = Period::between( '2026-12-19', '2026-12-19', $this->tz( 'Pacific/Kiritimati' ) );
		$kathmandu  = Period::between( '2026-12-19', '2026-12-19', $this->tz( 'Asia/Kathmandu' ) );

		$this->assertSame( array( '2026-12-18 10:00:00', '2026-12-19 10:00:00' ), $kiritimati->bounds() );
		$this->assertSame( '2026-12-18 18:15:00', $kathmandu->startUtc() );
	}

	public function test_day_whose_midnight_does_not_exist_starts_at_first_valid_instant(): void {
		$period = Period::between( '2018-11-04', '2018-11-04', $this->tz( 'America/Sao_Paulo' ) );

		$this->assertSame( '2018-11-04 03:00:00', $period->startUtc() );
	}

	public function test_days_span_dst_and_local_day_maps_utc_timestamps(): void {
		$period = Period::between( '2026-03-07', '2026-03-10', $this->tz( 'America/New_York' ) );

		$this->assertSame( array( '2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10' ), $period->days() );
		$this->assertSame( '2026-03-08', $period->localDay( '2026-03-09 03:30:00' ) );
		$this->assertSame( '2026-03-09', $period->localDay( '2026-03-09 04:00:00' ) );
		$this->assertNull( $period->localDay( '2026-03-07 04:59:59' ) );
		$this->assertNull( $period->localDay( '2026-03-11 04:00:00' ) );
		$this->assertNull( $period->localDay( 'not a date' ) );
	}

	public function test_late_evening_local_is_the_previous_utc_day(): void {
		$period = Period::between( '2026-12-19', '2026-12-19', $this->tz( 'America/New_York' ) );

		$this->assertSame( '2026-12-19', $period->localDay( '2026-12-20 02:00:00' ) );
	}

	public function test_presets_end_today_and_include_it(): void {
		$tz  = $this->tz( 'America/New_York' );
		$now = $this->utc( '2026-12-19 15:00:00' );

		$this->assertSame( array( '2026-12-19', '2026-12-19' ), array( Period::preset( 'today', $tz, $now )->startDate(), Period::preset( 'today', $tz, $now )->endDate() ) );
		$this->assertSame( '2026-12-13', Period::preset( 'last_7_days', $tz, $now )->startDate() );
		$this->assertSame( 7, Period::preset( 'last_7_days', $tz, $now )->dayCount() );

		$thirty = Period::preset( 'last_30_days', $tz, $now );
		$this->assertSame( '2026-11-20', $thirty->startDate() );
		$this->assertSame( '2026-12-19', $thirty->endDate() );
		$this->assertSame( 30, $thirty->dayCount() );

		$this->assertSame( '2026-12-01', Period::preset( 'this_month', $tz, $now )->startDate() );
	}

	public function test_last_month_is_the_whole_previous_calendar_month(): void {
		$tz = $this->tz( 'America/New_York' );

		$this->assertSame( array( '2026-11-01', '2026-11-30', 30 ), $this->month( 'last_month', $tz, '2026-12-19 15:00:00' ) );
		$this->assertSame( array( '2026-12-01', '2026-12-31', 31 ), $this->month( 'last_month', $tz, '2027-01-02 15:00:00' ) );
		$this->assertSame( array( '2028-02-01', '2028-02-29', 29 ), $this->month( 'last_month', $tz, '2028-03-10 15:00:00' ) );
		$this->assertSame( array( '2026-02-01', '2026-02-28', 28 ), $this->month( 'last_month', $tz, '2026-03-01 06:00:00' ) );
	}

	private function month( string $name, TimezoneService $tz, string $now ): array {
		$period = Period::preset( $name, $tz, $this->utc( $now ) );

		return array( $period->startDate(), $period->endDate(), $period->dayCount() );
	}

	public function test_today_is_business_local(): void {
		$period = Period::preset( 'today', $this->tz( 'Asia/Kathmandu' ), $this->utc( '2026-12-19 23:30:00' ) );

		$this->assertSame( '2026-12-20', $period->startDate() );
	}

	/** @dataProvider invalidInput */
	public function test_invalid_input_throws( string $from, string $to ): void {
		$this->expectException( InvalidArgumentException::class );

		Period::between( $from, $to, $this->tz( 'UTC' ) );
	}

	public function invalidInput(): array {
		return array(
			'impossible date' => array( '2026-02-30', '2026-03-01' ),
			'end before start' => array( '2026-03-02', '2026-03-01' ),
			'too long'        => array( '2025-01-01', '2026-02-05' ),
			'malformed'       => array( '19/12/2026', '2026-12-19' ),
		);
	}

	public function test_a_full_year_is_allowed(): void {
		$this->assertSame( 366, Period::between( '2024-01-01', '2024-12-31', $this->tz( 'UTC' ) )->dayCount() );
	}

	public function test_unknown_preset_throws(): void {
		$this->expectException( InvalidArgumentException::class );

		Period::preset( 'forever', $this->tz( 'UTC' ) );
	}

	public function test_from_input_prefers_preset_then_dates_then_default(): void {
		$tz = $this->tz( 'UTC' );

		$this->assertSame( 7, Period::fromInput( 'last_7_days', '2026-01-01', '2026-01-02', $tz )->dayCount() );
		$this->assertSame( 2, Period::fromInput( null, '2026-01-01', '2026-01-02', $tz )->dayCount() );
		$this->assertSame( 30, Period::fromInput( null, null, null, $tz )->dayCount() );
	}

	public function test_span_cap_applies_by_default_and_can_be_lifted(): void {
		try {
			Period::between( '2025-01-01', '2026-02-04', $this->tz( 'UTC' ) );
			$this->fail( 'a 400-day span must be refused' );
		} catch ( \InvalidArgumentException $e ) {
			$this->assertSame( Period::TOO_LONG, $e->getMessage() );
		}

		$this->assertSame( 900, Period::between( '2024-01-01', '2026-06-18', $this->tz( 'UTC' ), 5000 )->dayCount() );
	}
}
