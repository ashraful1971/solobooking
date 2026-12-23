// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { monthGrid, monthOf, shiftMonth } from './calendarGrid';

describe( 'monthGrid', () => {
	it( 'pads December 2026 to whole weeks starting Monday', () => {
		const grid = monthGrid( '2026-12', 1 );
		expect( grid.cells ).toHaveLength( 35 );
		expect( grid.from ).toBe( '2026-11-30' );
		expect( grid.to ).toBe( '2027-01-03' );
		expect( grid.cells[ 0 ].inMonth ).toBe( false );
		expect( grid.cells[ 1 ] ).toEqual( { date: '2026-12-01', day: 1, inMonth: true } );
	} );

	it( 'honours a Sunday week start and six-row months', () => {
		expect( monthGrid( '2026-12', 0 ).from ).toBe( '2026-11-29' );
		expect( monthGrid( '2026-08', 0 ).cells ).toHaveLength( 42 );
	} );

	it( 'stays within the 42-day API limit for every month', () => {
		for ( let m = 0; m < 24; m++ ) {
			expect( monthGrid( shiftMonth( '2026-01', m ), 6 ).cells.length ).toBeLessThanOrEqual( 42 );
		}
	} );

	it( 'shifts months across years', () => {
		expect( shiftMonth( '2026-12', 1 ) ).toBe( '2027-01' );
		expect( shiftMonth( '2026-01', -1 ) ).toBe( '2025-12' );
		expect( monthOf( '2026-12-16' ) ).toBe( '2026-12' );
	} );
} );
