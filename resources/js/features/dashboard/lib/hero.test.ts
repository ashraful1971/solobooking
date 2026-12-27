// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { booking } from './fixtures';
import { heroCountdown, heroLabel, selectHero } from './hero';
import { momentAt } from './time';

const now = { date: '2026-12-16', minutes: 9 * 60, instant: Date.UTC( 2026, 11, 16, 9 ) };

describe( 'selectHero', () => {
	it( 'features the first confirmed booking that has not finished', () => {
		const hero = selectHero(
			[
				booking( 1, '2026-12-16 08:00', '2026-12-16 08:45' ),
				booking( 2, '2026-12-16 10:00', '2026-12-16 11:00' ),
			],
			now,
		);
		expect( hero?.booking.id ).toBe( 2 );
		expect( hero?.startsIn ).toBe( 60 );
		expect( hero?.state ).toBe( 'later' );
		expect( heroLabel( hero! ) ).toBe( 'Up next' );
		expect( heroCountdown( hero! ) ).toBe( 'in 1h' );
	} );

	it( 'skips pending bookings', () => {
		const hero = selectHero(
			[
				booking( 1, '2026-12-16 09:30', '2026-12-16 10:00', { status: 'pending' } ),
				booking( 2, '2026-12-16 12:00', '2026-12-16 13:00' ),
			],
			now,
		);
		expect( hero?.booking.id ).toBe( 2 );
	} );

	it.each( [
		[ 0, 'active' ],
		[ 9, 'imminent' ],
		[ 10, 'soon' ],
		[ 30, 'soon' ],
		[ 31, 'later' ],
	] )( 'starting in %i minutes → %s', ( startsIn, state ) => {
		const at = ( minutes: number ) =>
			`2026-12-16 ${ String( Math.floor( minutes / 60 ) ).padStart( 2, '0' ) }:${ String(
				minutes % 60,
			).padStart( 2, '0' ) }`;
		const start = now.minutes + startsIn;
		expect( selectHero( [ booking( 1, at( start ), at( start + 30 ) ) ], now )?.state ).toBe(
			state,
		);
	} );

	it( 'reports a running booking as in progress with the time left', () => {
		const hero = selectHero( [ booking( 1, '2026-12-16 08:30', '2026-12-16 09:20' ) ], now );
		expect( hero?.state ).toBe( 'active' );
		expect( heroLabel( hero! ) ).toBe( 'In progress' );
		expect( heroCountdown( hero! ) ).toBe( '20 min left' );
	} );

	it( 'says tomorrow for next-day bookings and returns null when nothing is left', () => {
		const hero = selectHero( [ booking( 1, '2026-12-17 10:00', '2026-12-17 11:00' ) ], now );
		expect( heroCountdown( hero! ) ).toBe( 'tomorrow' );
		expect(
			selectHero( [ booking( 1, '2026-12-16 07:00', '2026-12-16 08:00' ) ], now ),
		).toBeNull();
	} );
} );

describe( 'selectHero across daylight-saving changes', () => {
	const utc = ( year: number, month: number, day: number, hour: number, minute = 0 ) =>
		`${ year }-${ String( month ).padStart( 2, '0' ) }-${ String( day ).padStart(
			2,
			'0',
		) } ${ String( hour ).padStart( 2, '0' ) }:${ String( minute ).padStart( 2, '0' ) }:00`;

	it( 'counts real minutes on a New York spring-forward day', () => {
		// 2027-03-14: clocks jump 02:00 → 03:00. At 01:30 EST (06:30Z) a 03:30 EDT (07:30Z) booking is 60 min away.
		const at = momentAt( Date.UTC( 2027, 2, 14, 6, 30 ), 'America/New_York' );
		const hero = selectHero(
			[
				booking( 1, '2027-03-14 03:30', '2027-03-14 04:00', {
					start_utc: utc( 2027, 3, 14, 7, 30 ),
					end_utc: utc( 2027, 3, 14, 8 ),
				} ),
			],
			{ ...at, instant: Date.UTC( 2027, 2, 14, 6, 30 ) },
		);
		expect( at ).toEqual( { date: '2027-03-14', minutes: 90 } );
		expect( hero?.startsIn ).toBe( 60 );
	} );

	it( 'features the right booking in the repeated fall-back hour', () => {
		// 2026-11-01: 01:00–02:00 happens twice. At the second 01:15 (06:15Z) the first 01:30 booking (05:30Z) is over.
		const instant = Date.UTC( 2026, 10, 1, 6, 15 );
		const hero = selectHero(
			[
				booking( 1, '2026-11-01 01:30', '2026-11-01 02:00', {
					start_utc: utc( 2026, 11, 1, 5, 30 ),
					end_utc: utc( 2026, 11, 1, 6 ),
				} ),
				booking( 2, '2026-11-01 01:30', '2026-11-01 02:00', {
					start_utc: utc( 2026, 11, 1, 6, 30 ),
					end_utc: utc( 2026, 11, 1, 7 ),
				} ),
			],
			{ ...momentAt( instant, 'America/New_York' ), instant },
		);
		expect( hero?.booking.id ).toBe( 2 );
		expect( hero?.startsIn ).toBe( 15 );
	} );
} );
