/* eslint-disable camelcase */
// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { deriveOwnerState, firstRunHeader, type OwnerKind } from './ownerState';

const flags = ( overrides = {} ) => ( {
	has_service: false,
	has_availability: false,
	has_booking_page: false,
	has_bookings: false,
	payments_blocked: false,
	...overrides,
} );

const done = {
	has_service: true,
	has_availability: true,
	has_booking_page: true,
};

describe( 'deriveOwnerState', () => {
	it( 'a new owner starts at the service step with three steps', () => {
		const state = deriveOwnerState( flags() );
		expect( state.kind ).toBe( 'setup' );
		expect( state.nextStep ).toBe( 'service' );
		expect( state.total ).toBe( 3 );
		expect( state.doneCount ).toBe( 0 );
		expect( state.steps.map( step => step.key ) ).toEqual( [ 'service', 'hours', 'publish' ] );
		expect( state.steps[ 2 ].enabled ).toBe( false );
	} );

	it( 'adds the payments step only while payments are blocked', () => {
		const blocked = deriveOwnerState(
			flags( { has_service: true, has_availability: true, payments_blocked: true } ),
		);
		expect( blocked.total ).toBe( 4 );
		expect( blocked.nextStep ).toBe( 'payments' );
		expect( blocked.steps[ 3 ].enabled ).toBe( false );
		expect( deriveOwnerState( flags() ).steps.some( step => step.key === 'payments' ) ).toBe(
			false,
		);
	} );

	it( 'unlocks publish once service and hours exist and payments are not blocked', () => {
		const state = deriveOwnerState( flags( { has_service: true, has_availability: true } ) );
		expect( state.nextStep ).toBe( 'publish' );
		expect( state.steps[ 2 ].enabled ).toBe( true );
	} );

	it( 'a complete setup without bookings is ready for the first booking', () => {
		const state = deriveOwnerState( flags( done ) );
		expect( state.kind ).toBe( 'first_booking' );
		expect( state.complete ).toBe( true );
		expect( state.firstRun ).toBe( true );
		expect( state.nextStep ).toBeNull();
	} );

	it( 'bookings make the owner established, or warned when setup is incomplete', () => {
		expect( deriveOwnerState( flags( { ...done, has_bookings: true } ) ).kind ).toBe(
			'established',
		);
		const warned = deriveOwnerState(
			flags( { ...done, has_availability: false, has_bookings: true } ),
		);
		expect( warned.kind ).toBe( 'incomplete_with_bookings' );
		expect( warned.firstRun ).toBe( false );
		expect( warned.nextStep ).toBe( 'hours' );
	} );

	it( 'covers every combination without ever onboarding an owner with bookings', () => {
		const bool = [ false, true ];
		for ( const has_service of bool ) {
			for ( const has_availability of bool ) {
				for ( const has_booking_page of bool ) {
					for ( const payments_blocked of bool ) {
						for ( const has_bookings of bool ) {
							const state = deriveOwnerState( {
								has_service,
								has_availability,
								has_booking_page,
								payments_blocked,
								has_bookings,
							} );
							const complete =
								has_service && has_availability && has_booking_page && ! payments_blocked;
							expect( state.complete ).toBe( complete );
							expect( state.total ).toBe( payments_blocked ? 4 : 3 );
							if ( has_bookings ) {
								expect( state.firstRun ).toBe( false );
							}
							expect( state.nextStep === null ).toBe( complete );
						}
					}
				}
			}
		}
	} );
} );

describe( 'firstRunHeader', () => {
	it( 'greets by first name with the matching summary', () => {
		expect( firstRunHeader( 'setup', 'Maya Bennett' ) ).toEqual( {
			title: 'Welcome, Maya',
			summary: 'Set up Solo Booking',
		} );
		expect( firstRunHeader( 'first_booking', '' ) ).toEqual( {
			title: 'Welcome',
			summary: 'Your booking page is ready',
		} );
	} );

	it( 'is absent for the regular dashboard', () => {
		const kinds: OwnerKind[] = [ 'established', 'incomplete_with_bookings' ];
		kinds.forEach( kind => expect( firstRunHeader( kind, 'Maya' ) ).toBeNull() );
	} );
} );
