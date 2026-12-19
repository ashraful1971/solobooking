// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { booking } from './fixtures';
import { daySummary, firstName, greetingFor } from './summary';

describe( 'summary', () => {
	it( 'greets by business hour', () => {
		expect( greetingFor( 0 ) ).toBe( 'Good morning' );
		expect( greetingFor( 719 ) ).toBe( 'Good morning' );
		expect( greetingFor( 720 ) ).toBe( 'Good afternoon' );
		expect( greetingFor( 1080 ) ).toBe( 'Good evening' );
	} );

	it( 'uses the first name only', () => {
		expect( firstName( 'Maya Chen' ) ).toBe( 'Maya' );
		expect( firstName( '' ) ).toBe( '' );
	} );

	it( 'summarises the day', () => {
		expect( daySummary( [] ) ).toBe( 'No bookings scheduled for today' );
		expect(
			daySummary( [
				booking( 1, '2026-12-16 09:00', '2026-12-16 10:00' ),
				booking( 2, '2026-12-16 11:00', '2026-12-16 11:30' ),
			] ),
		).toBe( '2 bookings today · 1h 30m with clients' );
	} );
} );
