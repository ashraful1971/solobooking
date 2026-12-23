// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import {
	addDays,
	clockMinutes,
	clockString,
	dayDiff,
	minutesFrom,
	momentAt,
	parseLocal,
} from './time';

describe( 'time', () => {
	it( 'parses business wall-clock strings', () => {
		expect( parseLocal( '2026-12-16 14:30:00' ) ).toEqual( { date: '2026-12-16', minutes: 870 } );
	} );

	it( 'counts days and minutes across midnight and month ends', () => {
		expect( dayDiff( '2027-01-01', '2026-12-31' ) ).toBe( 1 );
		expect( addDays( '2026-02-28', 1 ) ).toBe( '2026-03-01' );
		expect( minutesFrom( { date: '2026-12-17', minutes: 60 }, '2026-12-16' ) ).toBe( 1500 );
	} );

	it( 'reads the wall clock in the business timezone', () => {
		const instant = Date.UTC( 2026, 11, 16, 3, 5 );
		expect( momentAt( instant, 'America/New_York' ) ).toEqual( {
			date: '2026-12-15',
			minutes: 22 * 60 + 5,
		} );
		expect( momentAt( instant, 'UTC' ) ).toEqual( { date: '2026-12-16', minutes: 185 } );
	} );

	it( 'reads fixed-offset zones from WordPress manual offsets', () => {
		const instant = Date.UTC( 2026, 11, 16, 20, 0 );
		expect( momentAt( instant, '+05:30' ) ).toEqual( { date: '2026-12-17', minutes: 90 } );
		expect( momentAt( instant, '-03:00' ) ).toEqual( { date: '2026-12-16', minutes: 17 * 60 } );
	} );

	it( 'converts clock strings both ways, treating 24:00 as the end of day', () => {
		expect( clockMinutes( '24:00' ) ).toBe( 1440 );
		expect( clockMinutes( '09:30' ) ).toBe( 570 );
		expect( clockString( 570 ) ).toBe( '09:30' );
		expect( clockString( 1440 ) ).toBe( '00:00' );
	} );
} );
