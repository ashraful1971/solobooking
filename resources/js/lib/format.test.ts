// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { formatCurrency } from './format';

describe( 'formatCurrency', () => {
	it( 'drops minor digits for whole amounts only', () => {
		expect( formatCurrency( 15000, 'USD' ) ).toBe( '$150' );
		expect( formatCurrency( 0, 'USD' ) ).toBe( '$0' );
		expect( formatCurrency( 1250, 'USD' ) ).toBe( '$12.50' );
		expect( formatCurrency( 1205, 'USD' ) ).toBe( '$12.05' );
	} );

	it( 'keeps zero-decimal currencies without minor digits (amounts are still stored ÷100)', () => {
		expect( formatCurrency( 500, 'JPY' ) ).toBe( '¥5' );
	} );
} );
