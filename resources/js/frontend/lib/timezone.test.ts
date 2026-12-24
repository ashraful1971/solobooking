// @jest/globals ships with wp-scripts' jest; it is not a direct dependency
// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { wallTimeToInstant } from './timezone';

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
