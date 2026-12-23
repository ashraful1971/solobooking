// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { dateSpan, paramsFromQuery, queryFromParams, validCustom } from './period';

const today = '2026-12-16';
const parse = ( search: string ) => queryFromParams( new URLSearchParams( search ), today );

describe( 'statistics period', () => {
	it( 'defaults to the last seven days', () => {
		expect( parse( '' ) ).toEqual( { range: 'last_7_days' } );
		expect( parse( 'range=nonsense' ) ).toEqual( { range: 'last_7_days' } );
	} );

	it( 'reads presets and valid custom dates', () => {
		expect( parse( 'range=last_month' ) ).toEqual( { range: 'last_month' } );
		expect( parse( 'range=custom&from=2026-12-01&to=2026-12-10' ) ).toEqual( {
			range: 'custom',
			from: '2026-12-01',
			to: '2026-12-10',
		} );
	} );

	it( 'falls back for invalid custom dates', () => {
		expect( parse( 'range=custom&from=2026-12-10&to=2026-12-01' ).range ).toBe( 'last_7_days' );
		expect( parse( 'range=custom&from=2026-12-01&to=2026-12-20' ).range ).toBe( 'last_7_days' );
		expect( parse( 'range=custom&from=2025-01-01&to=2026-12-16' ).range ).toBe( 'last_7_days' );
		expect( parse( 'range=custom' ).range ).toBe( 'last_7_days' );
		expect( validCustom( '2026-12-16', '2026-12-16', today ) ).toBe( true );
	} );

	it( 'omits the default from the URL', () => {
		expect( paramsFromQuery( { range: 'last_7_days' } ) ).toEqual( {} );
		expect( paramsFromQuery( { range: 'this_month' } ) ).toEqual( { range: 'this_month' } );
	} );

	it( 'labels a span of dates', () => {
		expect( dateSpan( '2026-12-10', '2026-12-16' ) ).toMatch( /Dec\s*10\s*[–-]\s*16/ );
		expect( dateSpan( '2026-12-10', '2026-12-10' ) ).toBe( 'Dec 10' );
	} );
} );
