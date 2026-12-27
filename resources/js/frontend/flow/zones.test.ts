// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { cityName, defaultHour12, offsetLabel, zoneOptions } from './zones';

describe( 'zoneOptions', () => {
	it( 'puts the business and browser zones first, marked, without duplicates', () => {
		const options = zoneOptions( 'America/New_York', 'Europe/Berlin' );
		expect( options[ 0 ] ).toEqual( {
			value: 'America/New_York',
			label: 'America/New York · Business time',
		} );
		expect( options[ 1 ] ).toEqual( {
			value: 'Europe/Berlin',
			label: 'Europe/Berlin · Your time',
		} );
		expect( options.filter( o => o.value === 'America/New_York' ) ).toHaveLength( 1 );
		expect( options[ options.length - 1 ].value ).toBe( 'UTC' );
	} );

	it( 'merges the suffixes when the browser is in the business zone', () => {
		expect( zoneOptions( 'Asia/Dhaka', 'Asia/Dhaka' )[ 0 ].label ).toBe(
			'Asia/Dhaka · Business time · Your time',
		);
	} );

	it( 'drops invalid zones and labels fixed offsets', () => {
		const options = zoneOptions( '+05:30', 'Not/AZone' );
		expect( options[ 0 ] ).toEqual( { value: '+05:30', label: 'UTC+05:30 · Business time' } );
		expect( options.some( o => o.value === 'Not/AZone' ) ).toBe( false );
	} );
} );

describe( 'labels', () => {
	it( 'names cities and offsets', () => {
		expect( cityName( 'America/Los_Angeles' ) ).toBe( 'Los Angeles' );
		expect( cityName( '-03:00' ) ).toBe( 'UTC-03:00' );
		expect( cityName( 'Etc/GMT+5' ) ).toBe( 'UTC-05:00' );
		expect( offsetLabel( 'America/New_York', Date.parse( '2026-12-16T12:00:00Z' ) ) ).toBe(
			'GMT-5',
		);
		expect( offsetLabel( '+05:30', 0 ) ).toBe( 'UTC+05:30' );
	} );

	it( 'defaults to 12-hour for en-US and 24-hour for de-DE', () => {
		expect( defaultHour12( 'en-US' ) ).toBe( true );
		expect( defaultHour12( 'de-DE' ) ).toBe( false );
	} );
} );
