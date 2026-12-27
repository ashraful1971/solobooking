// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { axisLabels, barHeights, bucketLabel, chartHint } from './chart';

describe( 'chart', () => {
	it( 'labels a bucket', () => {
		expect( bucketLabel( { start: '2026-12-02', end: '2026-12-02' } ) ).toBe( 'Dec 2' );
		expect( bucketLabel( { start: '2026-12-02', end: '2026-12-03' } ) ).toBe( 'Dec 2 – Dec 3' );
	} );

	it( 'labels first, middle and last day, or every bar under five days', () => {
		expect( axisLabels( '2026-11-17', 30, [] ) ).toEqual( [ 'Nov 17', 'Dec 2', 'Dec 16' ] );
		const short = [
			{ start: '2026-12-15', end: '2026-12-15', amount: 0 },
			{ start: '2026-12-16', end: '2026-12-16', amount: 0 },
		];
		expect( axisLabels( '2026-12-15', 2, short ) ).toEqual( [ 'Dec 15', 'Dec 16' ] );
	} );

	it( 'names the bucket size', () => {
		expect( chartHint( 1 ) ).toBe( 'Daily totals' );
		expect( chartHint( 2 ) ).toBe( '2-day totals' );
	} );

	it( 'scales bars to the tallest', () => {
		const at = ( amount: number ) => ( { start: '', end: '', amount } );
		expect( barHeights( [ at( 50 ), at( 100 ), at( 0 ) ] ) ).toEqual( [ 50, 100, 0 ] );
		expect( barHeights( [ at( 0 ) ] ) ).toEqual( [ 0 ] );
	} );
} );
