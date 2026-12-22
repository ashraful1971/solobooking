// @jest/globals ships with wp-scripts' jest; it is not a direct dependency
// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { slotTimes, timeZoneLabel, wallTimeToInstant } from './timezone';

describe( 'wallTimeToInstant', () => {
	it( 'resolves a New York winter wall time (UTC-5)', () => {
		expect( wallTimeToInstant( '2026-12-16', '09:45:00', 'America/New_York' ).toISOString() ).toBe(
			'2026-12-16T14:45:00.000Z',
		);
	} );

	it( 'resolves a New York summer wall time (UTC-4)', () => {
		expect( wallTimeToInstant( '2026-07-01', '09:00:00', 'America/New_York' ).toISOString() ).toBe(
			'2026-07-01T13:00:00.000Z',
		);
	} );

	it( 'handles the day after spring-forward in Berlin', () => {
		expect( wallTimeToInstant( '2026-03-30', '10:00:00', 'Europe/Berlin' ).toISOString() ).toBe(
			'2026-03-30T08:00:00.000Z',
		);
	} );

	it( 'supports the fixed offsets WordPress stores', () => {
		expect( wallTimeToInstant( '2026-12-16', '09:00:00', '+05:30' ).toISOString() ).toBe(
			'2026-12-16T03:30:00.000Z',
		);
		expect( wallTimeToInstant( '2026-12-16', '09:00:00', '+00:00' ).toISOString() ).toBe(
			'2026-12-16T09:00:00.000Z',
		);
	} );
} );

describe( 'timeZoneLabel', () => {
	const at = new Date( '2026-12-16T12:00:00Z' );
	it( 'never repeats UTC', () => {
		expect( timeZoneLabel( 'UTC', at ) ).toBe( 'UTC' );
		expect( timeZoneLabel( '+00:00', at ) ).toBe( 'UTC' );
	} );
	it( 'labels fixed offsets', () => {
		expect( timeZoneLabel( '+05:30', at ) ).toBe( 'UTC+05:30' );
		expect( timeZoneLabel( '-03:00', at ) ).toBe( 'UTC-03:00' );
	} );
	it( 'combines the zone name and city for IANA zones', () => {
		expect( timeZoneLabel( 'America/New_York', at ) ).toBe( 'Eastern Time (New York)' );
	} );
	it( 'does not repeat a city already in the name', () => {
		expect( timeZoneLabel( 'Europe/London', at ) ).not.toMatch( /London.*London/ );
	} );
} );

describe( 'slotTimes', () => {
	it( 'puts the end of a slot that runs to midnight on the next day', () => {
		( window as unknown as { soloBooking: unknown } ).soloBooking = {
			business_tz: 'America/New_York',
		};
		const times = slotTimes( '2026-12-31', '23:30:00-00:00:00' );
		expect( times.start.toISOString() ).toBe( '2027-01-01T04:30:00.000Z' );
		expect( times.end.toISOString() ).toBe( '2027-01-01T05:00:00.000Z' );
		expect( slotTimes( '2026-12-31', '09:00:00-10:00:00' ).end.toISOString() ).toBe(
			'2026-12-31T15:00:00.000Z',
		);
	} );
} );
