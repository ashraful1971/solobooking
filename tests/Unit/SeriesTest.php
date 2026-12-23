<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use DateTimeZone;
use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\App\Support\Series;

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

	private function days( int $count ): array {
		$days = array();
		for ( $i = 0; $i < $count; $i++ ) {
			$days[ gmdate( 'Y-m-d', strtotime( '2026-01-01' ) + $i * 86400 ) ] = $i + 1;
		}

		return $days;
	}

	public function test_buckets_fold_thirty_days_into_fifteen_pairs(): void {
		$folded = Series::buckets( $this->days( 30 ) );

		$this->assertSame( 2, $folded['step'] );
		$this->assertCount( 15, $folded['buckets'] );
		$this->assertSame( array( 'start' => '2026-01-01', 'end' => '2026-01-02', 'amount' => 3 ), $folded['buckets'][0] );
	}

	public function test_buckets_short_uneven_and_long_series(): void {
		$five = Series::buckets( $this->days( 5 ) );
		$this->assertSame( array( 1, 5 ), array( $five['step'], count( $five['buckets'] ) ) );

		$uneven = Series::buckets( $this->days( 35 ) );
		$this->assertSame( array( 3, 12 ), array( $uneven['step'], count( $uneven['buckets'] ) ) );
		$this->assertSame( array( '2026-02-03', '2026-02-04' ), array( end( $uneven['buckets'] )['start'], end( $uneven['buckets'] )['end'] ) );

		$one = Series::buckets( $this->days( 1 ) );
		$this->assertSame( array( 1, 1 ), array( $one['step'], count( $one['buckets'] ) ) );

		$year = Series::buckets( $this->days( 366 ) );
		$this->assertSame( 23, $year['step'] );
		$this->assertCount( 16, $year['buckets'] );
	}

	public function test_buckets_cover_every_day_once_and_keep_the_sum(): void {
		foreach ( array( 1, 5, 30, 35, 366 ) as $count ) {
			$days   = $this->days( $count );
			$folded = Series::buckets( $days );
			$this->assertSame( array_sum( $days ), array_sum( array_column( $folded['buckets'], 'amount' ) ) );
			$this->assertSame( array_key_first( $days ), $folded['buckets'][0]['start'] );
			$this->assertSame( array_key_last( $days ), end( $folded['buckets'] )['end'] );
		}
	}
}
