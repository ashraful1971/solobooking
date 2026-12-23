<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use function Techimium\SoloBooking\app;

/**
 * Pins the slots the booking form offers, so the shared hours source (BusinessHours::sources)
 * cannot change them: weekly and default hours, custom hours, partial and multi-day blocks,
 * overlapping custom entries, DST days and month edges.
 */
class OfferedSlotsCharacterisationTest extends IntegrationTestCase {

	private const WEEK = array(
		'monday'    => array(
			array(
				'start' => '09:00:00',
				'end'   => '12:00:00',
			),
		),
		'tuesday'   => array(),
		'wednesday' => array(
			array(
				'start' => '09:00:00',
				'end'   => '17:00:00',
			),
		),
		'thursday'  => array(
			array(
				'start' => '09:00:00',
				'end'   => '17:00:00',
			),
		),
		'friday'    => array(
			array(
				'start' => '09:00:00',
				'end'   => '12:00:00',
			),
			array(
				'start' => '13:00:00',
				'end'   => '15:00:00',
			),
		),
		'saturday'  => array(),
		'sunday'    => array(
			array(
				'start' => '00:00:00',
				'end'   => '04:00:00',
			),
		),
	);

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->setOption( 'min_notice', '0' );
		$this->setOption( 'max_advance', '400' );
		$this->setOption( 'availability', (string) wp_json_encode( self::WEEK ) );
	}

	private function slots( string $date ): ?array {
		$type  = $this->createBookingType();
		$slots = app( SlotService::class )->getMonthlySlots( $type, (int) substr( $date, 5, 2 ), (int) substr( $date, 0, 4 ) );

		return $slots[ $date ] ?? null;
	}

	/** The first $weekday at least five weeks ahead, so notice never trims it. */
	private function next( string $weekday, int $weeks = 5 ): string {
		return ( new DateTimeImmutable( "+{$weeks} weeks", new DateTimeZone( 'UTC' ) ) )->modify( "next $weekday" )->format( 'Y-m-d' );
	}

	private function exception( string $type, string $start, string $end ): void {
		ScheduleException::create(
			array(
				'type'      => $type,
				'start_utc' => $start,
				'end_utc'   => $end,
				'source'    => 'manual',
			)
		);
	}

	private function newYork( string $local ): string {
		return ( new DateTimeImmutable( $local, new DateTimeZone( 'America/New_York' ) ) )->setTimezone( new DateTimeZone( 'UTC' ) )->format( 'Y-m-d H:i:s' );
	}

	public function test_weekly_hours_and_closed_days(): void {
		$monday = $this->next( 'monday' );

		$this->assertSame( array( '09:00:00-10:00:00', '10:00:00-11:00:00', '11:00:00-12:00:00' ), $this->slots( $monday ) );
		$this->assertNull( $this->slots( $this->next( 'tuesday' ) ) );
		$this->assertSame(
			array( '09:00:00-10:00:00', '10:00:00-11:00:00', '11:00:00-12:00:00', '13:00:00-14:00:00', '14:00:00-15:00:00' ),
			$this->slots( $this->next( 'friday' ) )
		);
	}

	public function test_default_hours_without_an_availability_option(): void {
		Option::query()->where( 'name', 'availability' )->delete();
		Option::written();

		$slots = $this->slots( $this->next( 'tuesday' ) );

		$this->assertCount( 12, $slots );
		$this->assertSame( '09:00:00-10:00:00', $slots[0] );
		$this->assertSame( '20:00:00-21:00:00', $slots[11] );
	}

	public function test_custom_hours_open_a_closed_day_and_replace_weekly_hours(): void {
		$tuesday = $this->next( 'tuesday' );
		$monday  = $this->next( 'monday' );
		$this->exception( 'open', "$tuesday 10:00:00", "$tuesday 12:30:00" );
		$this->exception( 'open', "$monday 14:00:00", "$monday 16:00:00" );

		$this->assertSame( array( '10:00:00-11:00:00', '11:00:00-12:00:00' ), $this->slots( $tuesday ) );
		$this->assertSame( array( '14:00:00-15:00:00', '15:00:00-16:00:00' ), $this->slots( $monday ) );
	}

	public function test_a_partial_block_removes_overlapping_slots_without_re_anchoring(): void {
		$monday = $this->next( 'monday' );
		$this->exception( 'block', "$monday 10:00:00", "$monday 10:30:00" );

		$this->assertSame( array( '09:00:00-10:00:00', '11:00:00-12:00:00' ), $this->slots( $monday ) );
	}

	public function test_a_multi_day_block_closes_the_days_it_covers(): void {
		$wednesday = $this->next( 'wednesday' );
		$thursday  = gmdate( 'Y-m-d', (int) strtotime( "$wednesday +1 day" ) );
		$friday    = gmdate( 'Y-m-d', (int) strtotime( "$wednesday +2 days" ) );
		$this->exception( 'block', "$wednesday 15:00:00", "$friday 10:00:00" );

		$this->assertSame(
			array( '09:00:00-10:00:00', '10:00:00-11:00:00', '11:00:00-12:00:00', '12:00:00-13:00:00', '13:00:00-14:00:00', '14:00:00-15:00:00' ),
			$this->slots( $wednesday )
		);
		$this->assertSame( array(), $this->slots( $thursday ) );
		$this->assertSame( array( '10:00:00-11:00:00', '11:00:00-12:00:00', '13:00:00-14:00:00', '14:00:00-15:00:00' ), $this->slots( $friday ) );
	}

	public function test_overlapping_custom_entries_each_contribute_their_own_grid(): void {
		$tuesday = $this->next( 'tuesday' );
		$this->exception( 'open', "$tuesday 09:00:00", "$tuesday 11:00:00" );
		$this->exception( 'open', "$tuesday 09:30:00", "$tuesday 11:30:00" );

		$this->assertSame(
			array( '09:00:00-10:00:00', '10:00:00-11:00:00', '09:30:00-10:30:00', '10:30:00-11:30:00' ),
			$this->slots( $tuesday )
		);
	}

	public function test_dst_days_skip_missing_times_and_offer_a_repeated_hour_once(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$zone        = new DateTimeZone( 'America/New_York' );
		$transitions = $zone->getTransitions( time() + 3 * DAY_IN_SECONDS, time() + 380 * DAY_IN_SECONDS );
		$days        = array();

		foreach ( array_slice( $transitions, 1 ) as $transition ) {
			$days[ $transition['isdst'] ? 'spring' : 'fall' ] = ( new DateTimeImmutable( '@' . $transition['ts'] ) )->setTimezone( $zone )->format( 'Y-m-d' );
		}

		$this->assertSame( array( '00:00:00-01:00:00', '01:00:00-03:00:00', '03:00:00-04:00:00' ), $this->slots( $days['spring'] ) );
		$this->assertSame( array( '00:00:00-01:00:00', '01:00:00-02:00:00', '02:00:00-03:00:00', '03:00:00-04:00:00' ), $this->slots( $days['fall'] ) );
	}

	public function test_month_edges_follow_the_local_day(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$first = ( new DateTimeImmutable( 'first day of +3 months', new DateTimeZone( 'UTC' ) ) )->format( 'Y-m-01' );
		$last  = gmdate( 'Y-m-d', (int) strtotime( "$first -1 day" ) );
		$this->setOption(
			'availability',
			(string) wp_json_encode(
				array_fill_keys(
					array( 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ),
					array(
						array(
							'start' => '20:00:00',
							'end'   => '23:00:00',
						),
					)
				)
			)
		);
		$this->exception( 'block', $this->newYork( "$last 22:00:00" ), $this->newYork( "$first 01:00:00" ) );
		$this->exception( 'open', $this->newYork( "$first 09:00:00" ), $this->newYork( "$first 11:00:00" ) );

		$this->assertSame( array( '20:00:00-21:00:00', '21:00:00-22:00:00' ), $this->slots( $last ) );
		$this->assertSame( array( '09:00:00-10:00:00', '10:00:00-11:00:00' ), $this->slots( $first ) );
	}
}
