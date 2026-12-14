// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { MAX_MONEY_CENTS, parseMoneyInput } from './money';

describe( 'parseMoneyInput', () => {
	it( 'treats blank input as no value', () => {
		expect( parseMoneyInput( '  ' ) ).toEqual( { cents: undefined } );
	} );

	it( 'converts decimals to whole cents', () => {
		expect( parseMoneyInput( '49.99' ) ).toEqual( { cents: 4999 } );
		expect( parseMoneyInput( '0.1' ) ).toEqual( { cents: 10 } );
	} );

	it( 'passes negatives through for the server to word', () => {
		expect( parseMoneyInput( '-5' ) ).toEqual( { cents: -500 } );
	} );

	it( 'rejects non-finite, non-numeric and overlarge input', () => {
		[ '1e400', 'abc', 'Infinity', '1,5', '1000001' ].forEach( text => {
			expect( parseMoneyInput( text ).error ).toBeTruthy();
		} );
		expect( parseMoneyInput( String( MAX_MONEY_CENTS / 100 ) ).error ).toBeUndefined();
	} );
} );
