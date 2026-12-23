// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { clockMinutes, clockString } from './clock';

describe( 'clock', () => {
	it( 'converts clock strings both ways, treating 24:00 as the end of day', () => {
		expect( clockMinutes( '24:00' ) ).toBe( 1440 );
		expect( clockMinutes( '09:30' ) ).toBe( 570 );
		expect( clockString( 570 ) ).toBe( '09:30' );
		expect( clockString( 1440 ) ).toBe( '00:00' );
	} );
	it( 'wraps minutes past midnight into the next day', () => {
		expect( clockString( 1530 ) ).toBe( '01:30' );
		expect( clockString( -30 ) ).toBe( '23:30' );
	} );
} );
