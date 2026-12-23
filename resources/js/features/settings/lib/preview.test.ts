// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { addDays, businessToday, previewDates } from './preview';

describe( 'client preview dates', () => {
	it( 'steps calendar days across DST changes and month ends', () => {
		expect( addDays( '2026-03-07', 1 ) ).toBe( '2026-03-08' );
		expect( addDays( '2026-03-08', 1 ) ).toBe( '2026-03-09' );
		expect( addDays( '2026-12-31', 1 ) ).toBe( '2027-01-01' );
	} );

	it( 'uses the business time zone for today', () => {
		const now = Date.UTC( 2026, 11, 22, 2, 0 );
		expect( businessToday( 'America/New_York', now ) ).toBe( '2026-12-21' );
		expect( businessToday( 'Asia/Tokyo', now ) ).toBe( '2026-12-22' );
		expect( businessToday( '+05:30', Date.UTC( 2026, 11, 22, 20, 0 ) ) ).toBe( '2026-12-23' );
		expect( businessToday( 'Not/AZone', now ) ).toBe( '2026-12-22' );
	} );

	it( 'shows the next week, or the changed dates on the Time off tab', () => {
		expect( previewDates( '2026-12-22', [], false ) ).toHaveLength( 7 );
		expect( previewDates( '2026-12-22', [ '2027-02-01' ], false )[ 0 ] ).toBe( '2026-12-22' );
		expect(
			previewDates( '2026-12-22', [ '2027-02-01', '2026-12-24', '2027-02-01' ], true ),
		).toEqual( [ '2026-12-24', '2027-02-01' ] );
		expect( previewDates( '2026-12-22', [], true ) ).toHaveLength( 7 );
	} );
} );
