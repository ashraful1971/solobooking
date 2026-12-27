// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import {
	checkMessage,
	connectionState,
	emptyStripeStatus,
	missingLabels,
	modeLabel,
	type StripeStatus,
} from './stripeStatus';

const status = ( overrides: Partial< StripeStatus > = {} ): StripeStatus => ( {
	...emptyStripeStatus(),
	...overrides,
} );

describe( 'stripeStatus', () => {
	it( 'derives the connection state from the server flags', () => {
		expect( connectionState( status() ) ).toBe( 'not_connected' );
		expect( connectionState( status( { secret_key_set: true } ) ) ).toBe( 'incomplete' );
		expect(
			connectionState(
				status( {
					publishable_key_set: true,
					secret_key_set: true,
					webhook_secret_set: true,
					ready: true,
				} ),
			),
		).toBe( 'connected' );
		expect(
			connectionState(
				status( {
					publishable_key_set: true,
					secret_key_set: true,
					webhook_secret_set: true,
					mode_mismatch: true,
				} ),
			),
		).toBe( 'attention' );
	} );

	it( 'lists the keys still missing, in form order', () => {
		expect( missingLabels( status( { secret_key_set: true } ) ) ).toEqual( [
			'Publishable key',
			'Webhook signing secret',
		] );
		expect(
			missingLabels(
				status( { publishable_key_set: true, secret_key_set: true, webhook_secret_set: true } ),
			),
		).toEqual( [] );
	} );

	it( 'names the mode only when the keys tell it', () => {
		expect( modeLabel( 'test' ) ).toBe( 'Test mode' );
		expect( modeLabel( 'live' ) ).toBe( 'Live mode' );
		expect( modeLabel( null ) ).toBeNull();
	} );

	it( 'prefers the server sentence and falls back per error code', () => {
		expect( checkMessage( { error: 'network', message: 'From the server.' } ) ).toBe(
			'From the server.',
		);
		expect( checkMessage( { error: 'invalid_key', message: '' } ) ).toMatch(
			/rejected the saved secret key/,
		);
		expect( checkMessage( { error: 'permission', message: '' } ) ).toMatch(
			/can’t read your account/,
		);
		expect( checkMessage( { error: 'network', message: '' } ) ).toMatch( /Couldn’t reach Stripe/ );
		expect( checkMessage( { error: 'missing_keys', message: '' } ) ).toBe(
			'Save your secret key first.',
		);
		expect( checkMessage( { error: 'unexpected', message: '' } ) ).toMatch(
			/Something went wrong/,
		);
		expect( checkMessage( { error: null, message: '' } ) ).toBe( 'Your secret key works.' );
	} );
} );
