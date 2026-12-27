// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { resolveReducedMotion } from './motion';

describe( 'resolveReducedMotion', () => {
	it( 'reduces when the OS asks, whatever the preference', () => {
		expect( resolveReducedMotion( true, false ) ).toBe( true );
		expect( resolveReducedMotion( true, true ) ).toBe( true );
	} );

	it( 'reduces when the owner turned Reduce motion on', () => {
		expect( resolveReducedMotion( false, true ) ).toBe( true );
	} );

	it( 'animates only when neither asks to reduce', () => {
		expect( resolveReducedMotion( false, false ) ).toBe( false );
	} );
} );
