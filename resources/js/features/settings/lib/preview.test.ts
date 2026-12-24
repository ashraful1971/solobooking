// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { previewDates } from './preview';

describe( 'client preview dates', () => {
	it( 'shows the next week, or the changed dates on the Time off tab', () => {
		expect( previewDates( '2026-12-22', [], false ) ).toHaveLength( 7 );
		expect( previewDates( '2026-12-22', [ '2027-02-01' ], false )[ 0 ] ).toBe( '2026-12-22' );
		expect(
			previewDates( '2026-12-22', [ '2027-02-01', '2026-12-24', '2027-02-01' ], true ),
		).toEqual( [ '2026-12-24', '2027-02-01' ] );
		expect( previewDates( '2026-12-22', [], true ) ).toHaveLength( 7 );
	} );
} );
