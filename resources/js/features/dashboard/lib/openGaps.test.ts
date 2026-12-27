// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { booking } from './fixtures';
import { laterToday, openGapBetween, withOpenGaps } from './openGaps';

describe( 'open gaps', () => {
	it( 'subtracts the previous booking buffer', () => {
		const first = booking( 1, '2026-12-16 09:00', '2026-12-16 10:00', { buffer_minutes: 15 } );
		const next = booking( 2, '2026-12-16 11:30', '2026-12-16 12:00' );
		expect( openGapBetween( first, next ) ).toEqual( { start: 615, end: 690, minutes: 75 } );
	} );

	it( 'hides gaps shorter than fifteen minutes', () => {
		const first = booking( 1, '2026-12-16 09:00', '2026-12-16 10:00', { buffer_minutes: 15 } );
		expect(
			openGapBetween( first, booking( 2, '2026-12-16 10:20', '2026-12-16 11:00' ) ),
		).toBeNull();
		expect(
			openGapBetween( first, booking( 3, '2026-12-16 10:30', '2026-12-16 11:00' ) ),
		).not.toBeNull();
	} );

	it( 'interleaves gap rows and never adds one before the first booking', () => {
		const rows = withOpenGaps( [
			booking( 1, '2026-12-16 09:00', '2026-12-16 10:00' ),
			booking( 2, '2026-12-16 12:00', '2026-12-16 13:00' ),
			booking( 3, '2026-12-16 13:00', '2026-12-16 14:00' ),
		] );
		expect( rows.map( row => row.kind ) ).toEqual( [ 'booking', 'gap', 'booking', 'booking' ] );
	} );

	it( 'lists only what is still ahead and not featured', () => {
		const list = [
			booking( 1, '2026-12-16 08:00', '2026-12-16 09:00' ),
			booking( 2, '2026-12-16 10:00', '2026-12-16 11:00' ),
			booking( 3, '2026-12-16 12:00', '2026-12-16 13:00' ),
		];
		expect( laterToday( list, Date.UTC( 2026, 11, 16, 9 ), 2 ).map( b => b.id ) ).toEqual( [ 3 ] );
	} );

	it( 'measures a gap in real minutes across a spring-forward change', () => {
		// The wall clock says 01:00 → 04:00 (3h) but the clocks skip an hour, so only 2h are free.
		const gap = openGapBetween(
			booking( 1, '2027-03-14 00:30', '2027-03-14 01:00', {
				start_utc: '2027-03-14 05:30:00',
				end_utc: '2027-03-14 06:00:00',
			} ),
			booking( 2, '2027-03-14 04:00', '2027-03-14 05:00', {
				start_utc: '2027-03-14 08:00:00',
				end_utc: '2027-03-14 09:00:00',
			} ),
		);
		expect( gap?.minutes ).toBe( 120 );
	} );
} );
