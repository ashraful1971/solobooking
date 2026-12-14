// @jest/globals ships with wp-scripts' jest; it is not a direct dependency
// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { availablePaymentMethods, paymentUnavailableNotice } from './payments';

const setConfig = ( config: Record< string, unknown > ) => {
	( window as unknown as { soloBooking: unknown } ).soloBooking = config;
};

describe( 'availablePaymentMethods', () => {
	it( 'falls back to cash only when there is no Stripe key and no flags', () => {
		setConfig( {} );
		expect( availablePaymentMethods() ).toEqual( [ 'cash' ] );
	} );

	it( 'falls back to card and cash when only a Stripe key exists', () => {
		setConfig( { stripe_key: 'pk_test' } );
		expect( availablePaymentMethods() ).toEqual( [ 'stripe', 'cash' ] );
	} );

	it( 'honours explicit flags', () => {
		setConfig( { stripe_key: 'pk_test', accept_card: true, accept_cash: false } );
		expect( availablePaymentMethods() ).toEqual( [ 'stripe' ] );
	} );

	it( 'never offers card without a key', () => {
		setConfig( { accept_card: true, accept_cash: false } );
		expect( availablePaymentMethods() ).toEqual( [] );
	} );
} );

describe( 'paymentUnavailableNotice', () => {
	it( 'names the business and its email', () => {
		setConfig( { business_name: 'Acme Studio', business_email: 'hi@acme.test' } );
		expect( paymentUnavailableNotice() ).toBe(
			"This service can't be booked online right now. Please contact Acme Studio · hi@acme.test.",
		);
	} );

	it( 'still reads well without contact details', () => {
		setConfig( {} );
		expect( paymentUnavailableNotice() ).toBe(
			"This service can't be booked online right now. Please contact us to book.",
		);
	} );
} );
