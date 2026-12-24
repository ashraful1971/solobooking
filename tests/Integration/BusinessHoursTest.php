<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\App\Services\Schedule\BusinessHours;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;
use function Techimium\SoloBooking\app;

class BusinessHoursTest extends IntegrationTestCase {

	private const MONDAY = '2026-12-14';

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->setOption(
			'availability',
			wp_json_encode(
				[
					'monday'  => [
						[
							'start' => '09:00:00',
							'end'   => '12:00:00',
						],
						[
							'start' => '11:00:00',
							'end'   => '17:00:00',
						],
					],
					'tuesday' => [],
				]
			)
		);
	}

	private function windows( string $from = self::MONDAY, string $to = '2026-12-15' ): array {
		$period = Period::between( $from, $to, app( TimezoneService::class ) );

		return app( BusinessHours::class )->windowsFor( $period );
	}

	private function exception( string $type, string $start, string $end ): void {
		ScheduleException::create(
			[
				'type'      => $type,
				'start_utc' => $start,
				'end_utc'   => $end,
				'source'    => 'manual',
			]
		);
	}

	public function test_weekly_hours_are_merged_and_closed_days_are_empty(): void {
		$windows = $this->windows();

		$this->assertSame(
			[
				[
					'start' => '09:00',
					'end'   => '17:00',
				],
			],
			$windows[ self::MONDAY ]
		);
		$this->assertSame( [], $windows['2026-12-15'] );
	}

	public function test_an_open_exception_replaces_the_weekly_hours(): void {
		$this->exception( 'open', '2026-12-15 10:00:00', '2026-12-15 12:30:00' );

		$this->assertSame(
			[
				[
					'start' => '10:00',
					'end'   => '12:30',
				],
			],
			$this->windows()['2026-12-15']
		);
	}

	public function test_a_block_splits_the_window_and_an_all_day_block_closes_it(): void {
		$this->exception( 'block', '2026-12-14 12:00:00', '2026-12-14 13:00:00' );

		$this->assertSame(
			[
				[
					'start' => '09:00',
					'end'   => '12:00',
				],
				[
					'start' => '13:00',
					'end'   => '17:00',
				],
			],
			$this->windows()[ self::MONDAY ]
		);

		$this->exception( 'block', '2026-12-14 00:00:00', '2026-12-15 00:00:00' );

		$this->assertSame( [], $this->windows()[ self::MONDAY ] );
	}

	public function test_midnight_is_reported_as_24_00(): void {
		$this->setOption(
			'availability',
			wp_json_encode(
				[
					'monday' => [
						[
							'start' => '18:00:00',
							'end'   => '24:00:00',
						],
					],
				]
			)
		);

		$this->assertSame(
			[
				[
					'start' => '18:00',
					'end'   => '24:00',
				],
			],
			$this->windows()[ self::MONDAY ]
		);
	}

	public function test_a_missing_option_falls_back_to_the_default_week(): void {
		$this->setOption( 'availability', '' );

		$this->assertSame(
			[
				[
					'start' => '09:00',
					'end'   => '21:00',
				],
			],
			$this->windows()[ self::MONDAY ]
		);
	}

	public function test_exceptions_follow_the_business_timezone(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$this->exception( 'block', '2026-12-14 17:00:00', '2026-12-14 18:00:00' );

		$this->assertSame(
			[
				[
					'start' => '09:00',
					'end'   => '12:00',
				],
				[
					'start' => '13:00',
					'end'   => '17:00',
				],
			],
			$this->windows()[ self::MONDAY ]
		);
	}
}
