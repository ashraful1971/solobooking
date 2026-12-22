// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import type { Booking } from '@/types/api';
import { dayHeading, groupByDay } from './agenda';

const at = ( id: number, start: string ) => ( { id, start_local: start } ) as Booking;

describe( 'groupByDay', () => {
	it( 'groups consecutive bookings on the same day, keeping list order', () => {
		const groups = groupByDay( [
			at( 1, '2026-12-16 09:00:00' ),
			at( 2, '2026-12-16 11:00:00' ),
			at( 3, '2026-12-18 10:00:00' ),
		] );
		expect( groups.map( group => [ group.date, group.bookings.map( b => b.id ) ] ) ).toEqual( [
			[ '2026-12-16', [ 1, 2 ] ],
			[ '2026-12-18', [ 3 ] ],
		] );
	} );
} );

describe( 'dayHeading', () => {
	const today = '2026-12-16';
	it( 'names today, tomorrow and yesterday', () => {
		expect( dayHeading( today, today ) ).toEqual( { title: 'Today', sub: 'Dec 16' } );
		expect( dayHeading( '2026-12-17', today ).title ).toBe( 'Tomorrow' );
		expect( dayHeading( '2026-12-15', today ).title ).toBe( 'Yesterday' );
	} );
	it( 'uses the weekday otherwise and adds the year outside this one', () => {
		expect( dayHeading( '2026-12-18', today ).title ).toBe( 'Friday' );
		expect( dayHeading( '2027-01-05', today ).sub ).toBe( 'Jan 5, 2027' );
	} );
} );
