<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use DateTimeZone;
use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Services\Schedule\SlotGenerator;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;

final class SlotGeneratorTest extends TestCase {

	private function tz( string $zone ): TimezoneService {
		return new TimezoneService( new DateTimeZone( $zone ) );
	}

	private function weekly( array $ranges ): array {
		return array_fill_keys(
			[ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ],
			$ranges
		);
	}

	/** @param string[] $slots */
	private function startsOf( array $slots ): array {
		return array_map(
			static function ( string $slot ): string {
				return explode( '-', $slot, 2 )[0];
			},
			$slots
		);
	}

	public function test_generates_expected_slots_for_a_normal_day(): void {
		$gen = new SlotGenerator(
			$this->weekly(
				[
					[
						'start' => '09:00:00',
						'end'   => '11:00:00',
					],
				]
			),
			[],
			30,
			0,
			6,
			2030,
			[],
			$this->tz( 'America/New_York' ),
			0,
			100000
		);

		$slots = $gen->generateMonthlySlots();

		$this->assertSame(
			[ '09:00:00-09:30:00', '09:30:00-10:00:00', '10:00:00-10:30:00', '10:30:00-11:00:00' ],
			$slots['2030-06-03']
		);
	}

	public function test_buffer_is_applied_between_slots(): void {
		$gen = new SlotGenerator(
			$this->weekly(
				[
					[
						'start' => '09:00:00',
						'end'   => '11:00:00',
					],
				]
			),
			[],
			30,
			15,
			6,
			2030,
			[],
			$this->tz( 'UTC' ),
			0,
			100000
		);

		$slots = $gen->generateMonthlySlots();

		// 30 min slot + 15 min buffer = 45 min step.
		$this->assertSame(
			[ '09:00:00-09:30:00', '09:45:00-10:15:00', '10:30:00-11:00:00' ],
			$slots['2030-06-03']
		);
	}

	public function test_spring_forward_gap_slots_are_skipped(): void {
		$gen = new SlotGenerator(
			$this->weekly(
				[
					[
						'start' => '01:00:00',
						'end'   => '04:00:00',
					],
				]
			),
			[],
			30,
			0,
			3,
			2030,
			[],
			$this->tz( 'America/New_York' ),
			0,
			100000
		);

		$slots = $gen->generateMonthlySlots();

		$dstStarts    = $this->startsOf( $slots['2030-03-10'] ); // DST begins this day (02:00 -> 03:00)
		$normalStarts = $this->startsOf( $slots['2030-03-03'] ); // ordinary day, same schedule

		foreach ( $dstStarts as $start ) {
			$this->assertFalse(
				$start >= '02:00:00' && $start < '03:00:00',
				"Slot starting $start falls inside the non-existent DST gap"
			);
		}

		$this->assertContains( '02:00:00', $normalStarts );
		$this->assertContains( '02:30:00', $normalStarts );
	}

	public function test_blocked_override_produces_no_slots(): void {
		$gen = new SlotGenerator(
			$this->weekly(
				[
					[
						'start' => '09:00:00',
						'end'   => '11:00:00',
					],
				]
			),
			[
				[
					'date'   => '2030-06-10',
					'status' => false,
					'slots'  => [],
				],
			],
			30,
			0,
			6,
			2030,
			[],
			$this->tz( 'UTC' ),
			0,
			100000
		);

		$slots = $gen->generateMonthlySlots();

		$this->assertArrayNotHasKey( '2030-06-10', $slots );
	}

	public function test_custom_override_replaces_day_hours(): void {
		$gen = new SlotGenerator(
			$this->weekly(
				[
					[
						'start' => '09:00:00',
						'end'   => '17:00:00',
					],
				]
			),
			[
				[
					'date'   => '2030-06-10',
					'status' => true,
					'slots'  => [
						[
							'start' => '13:00:00',
							'end'   => '14:00:00',
						],
					],
				],
			],
			30,
			0,
			6,
			2030,
			[],
			$this->tz( 'UTC' ),
			0,
			100000
		);

		$slots = $gen->generateMonthlySlots();

		$this->assertSame( [ '13:00:00-13:30:00', '13:30:00-14:00:00' ], $slots['2030-06-10'] );
	}

	public function test_booked_slots_are_excluded(): void {
		$gen = new SlotGenerator(
			$this->weekly(
				[
					[
						'start' => '09:00:00',
						'end'   => '11:00:00',
					],
				]
			),
			[],
			30,
			0,
			6,
			2030,
			[ '2030-06-03' => [ [ '09:30:00', '10:00:00' ] ] ],
			$this->tz( 'UTC' ),
			0,
			100000
		);

		$slots = $gen->generateMonthlySlots();

		$this->assertNotContains( '09:30:00-10:00:00', $slots['2030-06-03'] );
		$this->assertContains( '09:00:00-09:30:00', $slots['2030-06-03'] );
	}
}
