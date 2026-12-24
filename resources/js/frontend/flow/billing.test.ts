// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it, beforeEach } from '@jest/globals';
import {
	billText,
	MIN_CARD_CHARGE,
	offeredMethods,
	paidLine,
	payableCents,
	paymentBlocked,
	submitLabel,
} from './billing';

const service = ( overrides = {} ) => ( {
	id: 1,
	name: 'Strategy',
	price: 15000,
	duration: 60,
	deposit_type: 'fixed',
	deposit_amount: 5000,
	...overrides,
} );

beforeEach( () => {
	( window as unknown as { soloBooking: unknown } ).soloBooking = { currency: 'USD' };
} );

describe( 'billing', () => {
	it( 'charges the deposit, capped at the price', () => {
		expect( payableCents( service() ) ).toBe( 5000 );
		expect( payableCents( service( { deposit_type: 'percent', deposit_amount: 100 } ) ) ).toBe(
			15000,
		);
		expect( payableCents( service( { price: 0 } ) ) ).toBe( 0 );
	} );

	it( 'offers methods only when something is due now', () => {
		expect( offeredMethods( service(), [ 'stripe', 'cash' ] ) ).toEqual( [ 'stripe', 'cash' ] );
		expect( offeredMethods( service( { deposit_amount: 0 } ), [ 'cash' ] ) ).toEqual( [] );
		expect( paymentBlocked( service(), [] ) ).toBe( true );
		expect( paymentBlocked( service( { price: 0 } ), [] ) ).toBe( false );
	} );

	it( 'words the bill for each case', () => {
		expect( billText( service( { price: 0 } ), '' ) ).toBe( 'No payment needed' );
		expect( billText( service(), 'cash' ) ).toBe( '$150 at your appointment' );
		expect( billText( service( { deposit_amount: 0 } ), '' ) ).toBe( '$150 at your appointment' );
		expect( billText( service(), 'stripe' ) ).toBe( '$50 now · $100 at your appointment' );
		expect( billText( service( { deposit_amount: 15000 } ), 'stripe' ) ).toBe( '$150 now' );
	} );

	it( 'labels the submit button and the paid line', () => {
		expect( submitLabel( service(), 'stripe' ) ).toBe( 'Continue to payment' );
		expect( submitLabel( service(), 'cash' ) ).toBe( 'Confirm booking' );
		expect( paidLine( service(), 5000 ) ).toBe( '$50 paid · $100 left' );
		expect( paidLine( service(), 15000 ) ).toBe( '$150 paid' );
		expect( paidLine( service(), 14000, 0 ) ).toBe( '$140 paid' );
		expect( paidLine( service(), 0 ) ).toBe( '$150 at your appointment' );
		expect( paidLine( service( { price: 0 } ), 0 ) ).toBe( 'No payment needed' );
		expect( paidLine( service( { currency: 'EUR' } ), 5000 ) ).toBe( '€50 paid · €100 left' );
	} );

	it( 'never offers card below the Stripe minimum charge', () => {
		const tiny = service( { price: 4000, deposit_type: 'fixed', deposit_amount: 49 } );
		expect( offeredMethods( tiny, [ 'stripe', 'cash' ] ) ).toEqual( [ 'cash' ] );
		expect( paymentBlocked( tiny, [ 'stripe' ] ) ).toBe( true );
		const enough = { ...tiny, deposit_amount: MIN_CARD_CHARGE };
		expect( offeredMethods( enough, [ 'stripe', 'cash' ] ) ).toEqual( [ 'stripe', 'cash' ] );
	} );
} );
