<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use DateTimeZone;
use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Services\TimezoneService;
use Techimium\SoloBooking\Support\Period;
use Techimium\SoloBooking\Support\Series;

final class SeriesTest extends TestCase {

	private function period( string $zone, string $from, string $to ): Period {
		return Period::between( $from, $to, new TimezoneService( new DateTimeZone( $zone ) ) );
	}

	public function test_empty_days_are_zero_filled_in_order(): void {
		$period = $this->period( 'UTC', '2026-12-13', '2026-12-19' );
		$series = Series::byDay( $period, array( '2026-12-14 10:00:00', '2026-12-14 11:00:00', '2026-12-18 01:00:00' ), static fn ( $ts ) => $ts );

		$this->assertSame( $period->days(), array_keys( $series ) );
		$this->assertSame( array( 0, 2, 0, 0, 0, 1, 0 ), array_values( $series ) );
	}

	public function test_rows_bucket_by_local_not_utc_day_and_outside_rows_are_ignored(): void {
		$period = $this->period( 'America/New_York', '2026-12-19', '2026-12-19' );
		$series = Series::byDay( $period, array( '2026-12-20 02:00:00', '2026-12-20 05:00:00', '2026-12-19 04:59:59', 'garbage' ), static fn ( $ts ) => $ts );

		$this->assertSame( array( '2026-12-19' => 1 ), $series );
	}

	public function test_net_receipts_sum_values_as_integers(): void {
		$period   = $this->period( 'UTC', '2026-12-13', '2026-12-19' );
		$payments = array(
			array( 'at' => '2026-12-15 09:00:00', 'amount' => 5000, 'refunded' => 1000 ),
			array( 'at' => '2026-12-17 09:00:00', 'amount' => 2000, 'refunded' => 0 ),
		);
		$series   = Series::byDay( $period, $payments, static fn ( $p ) => $p['at'], static fn ( $p ) => $p['amount'] - $p['refunded'] );

		$this->assertSame( array( 0, 0, 4000, 0, 2000, 0, 0 ), array_values( $series ) );
	}
}
