// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import {
	MAX_MONEY_CENTS,
	currentCurrency,
	parseMoneyInput,
	remainingCents,
	setCurrency,
} from './money';

describe( 'parseMoneyInput', () => {
	it( 'treats blank input as no value', () => {
		expect( parseMoneyInput( '  ' ) ).toEqual( { cents: undefined } );
	} );

	it( 'converts decimals to whole cents', () => {
		expect( parseMoneyInput( '49.99' ) ).toEqual( { cents: 4999 } );
		expect( parseMoneyInput( '0.1' ) ).toEqual( { cents: 10 } );
	} );

	it( 'rejects negatives and more than two decimals instead of rounding', () => {
		expect( parseMoneyInput( '-5' ).error ).toBeTruthy();
		expect( parseMoneyInput( '10.005' ).error ).toBeTruthy();
		expect( parseMoneyInput( '10.50' ) ).toEqual( { cents: 1050 } );
	} );

	it( 'rejects non-finite, non-numeric and overlarge input', () => {
		[ '1e400', 'abc', 'Infinity', '1,5', '1000001' ].forEach( text => {
			expect( parseMoneyInput( text ).error ).toBeTruthy();
		} );
		expect( parseMoneyInput( String( MAX_MONEY_CENTS / 100 ) ).error ).toBeUndefined();
	} );
} );

describe( 'remainingCents', () => {
	it( 'is the price minus the deposit', () => {
		expect( remainingCents( 12000, 'percent', 25 ) ).toBe( 9000 );
		expect( remainingCents( 15000, 'fixed', 5000 ) ).toBe( 10000 );
	} );

	it( 'is the full price without a deposit and zero when free', () => {
		expect( remainingCents( 9000, undefined, 0 ) ).toBe( 9000 );
		expect( remainingCents( 0, 'percent', 50 ) ).toBe( 0 );
	} );

	it( 'never goes below zero', () => {
		expect( remainingCents( 1000, 'fixed', 5000 ) ).toBe( 0 );
	} );
} );

describe( 'currency', () => {
	it( 'starts from the localized config and follows a saved change without touching it', () => {
		( window as unknown as { soloBooking: { currency: string } } ).soloBooking = {
			currency: 'GBP',
		};
		expect( currentCurrency() ).toBe( 'GBP' );
		setCurrency( 'eur' );
		expect( currentCurrency() ).toBe( 'EUR' );
		expect( window.soloBooking.currency ).toBe( 'GBP' );
	} );
} );
