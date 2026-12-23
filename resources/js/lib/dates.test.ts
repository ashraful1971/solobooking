// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { addDays, businessToday, monthOf, toYmd } from './dates';

describe( 'calendar dates', () => {
	it( 'steps calendar days across DST changes and month ends', () => {
		expect( addDays( '2026-03-07', 1 ) ).toBe( '2026-03-08' );
		expect( addDays( '2026-03-08', 1 ) ).toBe( '2026-03-09' );
		expect( addDays( '2026-02-28', 1 ) ).toBe( '2026-03-01' );
		expect( addDays( '2026-12-31', 1 ) ).toBe( '2027-01-01' );
		expect( addDays( '2027-01-01', -1 ) ).toBe( '2026-12-31' );
	} );

	it( 'reads the month of a date', () => {
		expect( monthOf( '2026-12-16' ) ).toBe( '2026-12' );
	} );
} );

describe( 'businessToday', () => {
	const now = Date.UTC( 2026, 11, 22, 2, 0 );

	it( 'uses the business time zone, named or a fixed offset', () => {
		expect( businessToday( 'America/New_York', now ) ).toBe( '2026-12-21' );
		expect( businessToday( 'Asia/Tokyo', now ) ).toBe( '2026-12-22' );
		expect( businessToday( '+05:30', Date.UTC( 2026, 11, 22, 20, 0 ) ) ).toBe( '2026-12-23' );
	} );

	it( 'falls back to the browser date when the zone is missing or unknown', () => {
		expect( businessToday( undefined, now ) ).toBe( toYmd( new Date( now ) ) );
		expect( businessToday( 'Not/AZone', now ) ).toBe( toYmd( new Date( now ) ) );
	} );
} );
