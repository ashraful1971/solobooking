// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { DEFAULT_PERIOD, periodFromSearch, periodParams, rangeError, rangeLabel } from './period';

describe( 'periodFromSearch', () => {
	it( 'reads the dashboard breakdown link', () => {
		expect( periodFromSearch( new URLSearchParams( 'range=last_7_days' ) ) ).toEqual( {
			key: 'last_7_days',
		} );
		expect( periodFromSearch( new URLSearchParams( 'range=last_month' ) ) ).toEqual( {
			key: 'last_month',
		} );
		expect(
			periodFromSearch( new URLSearchParams( 'range=custom&from=2026-01-01&to=2026-01-31' ) ),
		).toEqual( { key: 'custom', from: '2026-01-01', to: '2026-01-31' } );
	} );

	it( 'falls back to the last 30 days', () => {
		expect( periodFromSearch( new URLSearchParams( '' ) ) ).toEqual( DEFAULT_PERIOD );
		expect( periodFromSearch( new URLSearchParams( 'range=forever' ) ) ).toEqual( DEFAULT_PERIOD );
		expect(
			periodFromSearch( new URLSearchParams( 'range=custom&from=2026-02-01&to=2026-01-01' ) ),
		).toEqual( DEFAULT_PERIOD );
	} );
} );

describe( 'rangeError', () => {
	it( 'applies the server rules', () => {
		expect( rangeError( '2026-01-01', '2026-01-01' ) ).toBeNull();
		expect( rangeError( '', '2026-01-01' ) ).toBe( 'Choose a start and an end date.' );
		expect( rangeError( '2026-01-02', '2026-01-01' ) ).toBe(
			'Choose an end date on or after the start date.',
		);
		expect( rangeError( '2025-01-01', '2026-01-01' ) ).toBeNull();
		expect( rangeError( '2025-01-01', '2026-01-02' ) ).toBe( 'Choose a range of up to 366 days.' );
	} );
} );

describe( 'periodParams and rangeLabel', () => {
	it( 'sends a preset or the dates', () => {
		expect( periodParams( { key: 'all' } ) ).toEqual( { period: 'all' } );
		expect( periodParams( { key: 'custom', from: 'a', to: 'b' } ) ).toEqual( {
			from: 'a',
			to: 'b',
		} );
	} );

	it( 'formats a range or a single day', () => {
		expect( rangeLabel( '2026-11-17', '2026-12-16' ) ).toMatch( /Nov 17\s*–\s*Dec 16, 2026/ );
		expect( rangeLabel( '2026-12-16', '2026-12-16' ) ).toBe( 'Dec 16, 2026' );
	} );
} );
