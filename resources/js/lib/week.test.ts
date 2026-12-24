// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { orderedDayKeys, weekStartsOn } from './week';

describe( 'orderedDayKeys', () => {
	it( 'starts at Sunday for 0', () => {
		expect( orderedDayKeys( 0 )[ 0 ] ).toBe( 'sunday' );
	} );
	it( 'starts at Monday and ends on Sunday for 1', () => {
		const days = orderedDayKeys( 1 );
		expect( days[ 0 ] ).toBe( 'monday' );
		expect( days[ 6 ] ).toBe( 'sunday' );
	} );
	it( 'starts at Saturday for 6', () => {
		expect( orderedDayKeys( 6 )[ 0 ] ).toBe( 'saturday' );
	} );
} );

describe( 'weekStartsOn', () => {
	it( 'defaults to Sunday when unconfigured or invalid', () => {
		( window as unknown as { soloBooking?: unknown } ).soloBooking = {};
		expect( weekStartsOn() ).toBe( 0 );
		( window as unknown as { soloBooking?: unknown } ).soloBooking = { start_of_week: 9 };
		expect( weekStartsOn() ).toBe( 0 );
	} );
	it( 'reads start_of_week from the localized config', () => {
		( window as unknown as { soloBooking?: unknown } ).soloBooking = { start_of_week: '1' };
		expect( weekStartsOn() ).toBe( 1 );
	} );
} );
