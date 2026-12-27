// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { isStepComplete, parseStep, returnHint } from './returnFlow';

const status = ( overrides = {} ) => ( {
	has_service: false,
	has_availability: false,
	payments_blocked: true,
	...overrides,
} );

describe( 'returnFlow', () => {
	it( 'accepts only the three guided steps', () => {
		expect( parseStep( 'service' ) ).toBe( 'service' );
		expect( parseStep( 'hours' ) ).toBe( 'hours' );
		expect( parseStep( 'payments' ) ).toBe( 'payments' );
		expect( parseStep( 'payment' ) ).toBeNull();
		expect( parseStep( '' ) ).toBeNull();
		expect( parseStep( null ) ).toBeNull();
	} );

	it( 'completes each step from fresh setup data', () => {
		expect( isStepComplete( 'service', status( { has_service: true } ) ) ).toBe( true );
		expect( isStepComplete( 'service', status() ) ).toBe( false );
		expect( isStepComplete( 'hours', status( { has_availability: true } ) ) ).toBe( true );
		expect( isStepComplete( 'payments', status() ) ).toBe( false );
		expect( isStepComplete( 'payments', status( { payments_blocked: false } ) ) ).toBe( true );
	} );

	it( 'changes the hint once a save did not complete the step', () => {
		expect( returnHint( 'service', false ) ).toBe( 'Add an active service to continue.' );
		expect( returnHint( 'service', true ) ).toBe( 'Make a service active to complete this step.' );
		expect( returnHint( 'hours', true ) ).toBe( 'Turn on at least one day to complete this step.' );
		expect( returnHint( 'payments', true ) ).toBe( 'Choose cash or set up Stripe to continue.' );
	} );
} );
