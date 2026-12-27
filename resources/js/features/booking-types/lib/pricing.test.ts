// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { depositBreakdown, effectiveBuffer, serviceMeta } from './pricing';

describe( 'effectiveBuffer', () => {
	it( 'prefers the service buffer, else the default', () => {
		expect( effectiveBuffer( 15, 10 ) ).toBe( 15 );
		expect( effectiveBuffer( 0, 10 ) ).toBe( 10 );
		expect( effectiveBuffer( undefined, 0 ) ).toBe( 0 );
		expect( effectiveBuffer( 0, -5 ) ).toBe( 0 );
	} );
} );

describe( 'depositBreakdown', () => {
	it( 'splits a percent deposit', () => {
		expect(
			depositBreakdown( { price: 12000, deposit_type: 'percent', deposit_amount: 25 } ),
		).toEqual( {
			price: 12000,
			deposit: 3000,
			remaining: 9000,
			percent: 25,
		} );
	} );

	it( 'splits a fixed deposit', () => {
		expect(
			depositBreakdown( { price: 15000, deposit_type: 'fixed', deposit_amount: 5000 } ),
		).toMatchObject( {
			deposit: 5000,
			remaining: 10000,
			percent: null,
		} );
	} );

	it( 'rounds a percent deposit to whole cents like the server', () => {
		expect(
			depositBreakdown( { price: 999, deposit_type: 'percent', deposit_amount: 33 } ).deposit,
		).toBe( 330 );
	} );

	it( 'has no deposit for a free service or a stored fixed zero', () => {
		expect(
			depositBreakdown( { price: 0, deposit_type: 'percent', deposit_amount: 50 } ).deposit,
		).toBe( 0 );
		expect(
			depositBreakdown( { price: 9000, deposit_type: 'fixed', deposit_amount: 0 } ),
		).toMatchObject( {
			deposit: 0,
			remaining: 9000,
		} );
	} );
} );

describe( 'serviceMeta', () => {
	it( 'lists buffer and deposit', () => {
		expect(
			serviceMeta(
				{ price: 12000, buffer_time: 15, deposit_type: 'percent', deposit_amount: 25 },
				0,
			),
		).toBe( '15 min buffer · 25% deposit' );
		expect(
			serviceMeta(
				{ price: 15000, buffer_time: 15, deposit_type: 'fixed', deposit_amount: 5000 },
				0,
			),
		).toBe( '15 min buffer · $50 deposit' );
	} );

	it( 'says no buffer, and uses the default buffer', () => {
		expect( serviceMeta( { price: 0, buffer_time: 0 }, 0 ) ).toBe( 'No buffer' );
		expect( serviceMeta( { price: 0, buffer_time: 0 }, 10 ) ).toBe( '10 min buffer' );
	} );
} );
