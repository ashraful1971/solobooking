// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { getSetupSteps, isSetupComplete } from './setup';

const setup = ( overrides = {} ) => ( {
	has_service: false,
	has_availability: false,
	has_booking_page: false,
	booking_page_url: null,
	payments_ready: false,
	payments_blocked: false,
	...overrides,
} );

describe( 'isSetupComplete', () => {
	it( 'is complete when the server sends no setup block', () => {
		expect( isSetupComplete( undefined ) ).toBe( true );
	} );

	it( 'needs service, hours and a booking page', () => {
		expect( isSetupComplete( setup( { has_service: true, has_availability: true } ) ) ).toBe(
			false,
		);
		expect(
			isSetupComplete(
				setup( { has_service: true, has_availability: true, has_booking_page: true } ),
			),
		).toBe( true );
	} );

	it( 'does not require payments', () => {
		expect(
			isSetupComplete(
				setup( {
					has_service: true,
					has_availability: true,
					has_booking_page: true,
					payments_ready: false,
				} ),
			),
		).toBe( true );
	} );
} );

describe( 'blocked payments', () => {
	const ready = { has_service: true, has_availability: true, has_booking_page: true };

	it( 'keeps setup incomplete and makes the payments step required', () => {
		const blocked = setup( { ...ready, payments_blocked: true } );
		expect( isSetupComplete( blocked ) ).toBe( false );
		const step = getSetupSteps( blocked ).find( item => item.key === 'payments' );
		expect( step?.optional ).toBe( false );
		expect( step?.description ).toContain( "can't book" );
	} );
} );

describe( 'getSetupSteps', () => {
	it( 'lists the steps in order with only Stripe optional', () => {
		const steps = getSetupSteps( setup( { has_service: true } ) );
		expect( steps.map( step => step.key ) ).toEqual( [ 'service', 'hours', 'page', 'payments' ] );
		expect( steps.map( step => step.done ) ).toEqual( [ true, false, false, false ] );
		expect( steps.filter( step => step.optional ).map( step => step.key ) ).toEqual( [
			'payments',
		] );
	} );
} );
