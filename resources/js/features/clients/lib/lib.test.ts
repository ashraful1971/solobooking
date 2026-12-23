// eslint-disable-next-line import/no-extraneous-dependencies
import { afterEach, describe, expect, it } from '@jest/globals';
import { bookingDateCell, visitWhen } from './bookingDate';
import { clientSince } from './clientSince';
import { clampedPage, DEFAULT_QUERY, exportParams, listParams } from './params';
import { resolveSelection, sameClient } from './selection';
import { nextSortState } from './sort';
import { recentVisits, timeline } from './timeline';

describe( 'nextSortState', () => {
	it( 'flips the active heading', () => {
		expect( nextSortState( { sort: 'next', direction: 'asc' }, 'next' ) ).toEqual( {
			sort: 'next',
			direction: 'desc',
		} );
		expect( nextSortState( { sort: 'paid', direction: 'desc' }, 'paid' ) ).toEqual( {
			sort: 'paid',
			direction: 'asc',
		} );
	} );

	it( 'starts paid, last and count descending, the others ascending', () => {
		for ( const key of [ 'paid', 'last', 'count' ] as const ) {
			expect( nextSortState( { sort: 'next', direction: 'asc' }, key ).direction ).toBe( 'desc' );
		}
		expect( nextSortState( { sort: 'paid', direction: 'desc' }, 'name' ).direction ).toBe( 'asc' );
		expect( nextSortState( { sort: 'paid', direction: 'desc' }, 'next' ).direction ).toBe( 'asc' );
	} );
} );

describe( 'resolveSelection', () => {
	const rows = [ { email: 'a@example.com' }, { email: 'b@example.com' } ];

	it( 'defaults to the first row and keeps an explicit choice, even off the page', () => {
		expect( resolveSelection( rows, null ) ).toBe( 'a@example.com' );
		expect( resolveSelection( rows, 'b@example.com' ) ).toBe( 'b@example.com' );
		expect( resolveSelection( rows, 'new@example.com' ) ).toBe( 'new@example.com' );
		expect( resolveSelection( [], null ) ).toBeNull();
	} );

	it( 'compares emails case-insensitively', () => {
		expect( sameClient( 'Ana@Example.com', 'ana@example.com' ) ).toBe( true );
		expect( sameClient( null, 'ana@example.com' ) ).toBe( false );
	} );
} );

describe( 'timeline', () => {
	const b = ( id: number, upcoming: boolean ) => ( { id, upcoming } );

	it( 'lists upcoming soonest first, then the rest newest first', () => {
		// Newest first, as the server sends them.
		const bookings = [ b( 5, true ), b( 4, true ), b( 3, false ), b( 2, false ), b( 1, false ) ];
		expect( timeline( bookings ).map( x => x.id ) ).toEqual( [ 4, 5, 3, 2, 1 ] );
		expect( recentVisits( bookings ).map( x => x.id ) ).toEqual( [ 4, 5, 3 ] );
		expect( recentVisits( [ b( 1, false ) ] ) ).toHaveLength( 1 );
	} );
} );

describe( 'bookingDateCell', () => {
	it( 'says Today and Tomorrow with a time', () => {
		expect( bookingDateCell( '2026-12-16 09:30:00', '2026-12-16' ) ).toEqual( {
			kind: 'today',
			label: 'Today',
			time: '9:30 AM',
		} );
		expect( bookingDateCell( '2026-12-17 13:30:00', '2026-12-16' ) ).toMatchObject( {
			kind: 'tomorrow',
			time: '1:30 PM',
		} );
	} );

	it( 'shows the year only when it differs', () => {
		expect( bookingDateCell( '2026-12-07 10:00:00', '2026-12-16' ).label ).toBe( 'Dec 7' );
		expect( bookingDateCell( '2025-11-25 10:00:00', '2026-12-16' ).label ).toBe( 'Nov 25, 2025' );
		expect( bookingDateCell( '2027-01-02 10:00:00', '2026-12-31' ).label ).toBe( 'Jan 2, 2027' );
	} );

	it( 'is empty without a date', () => {
		expect( bookingDateCell( null, '2026-12-16' ).kind ).toBe( 'none' );
	} );

	it( 'formats visit rows', () => {
		expect( visitWhen( '2026-12-16 09:30:00', '2026-12-16' ) ).toBe( 'Today · 9:30 AM' );
		expect( visitWhen( '2026-12-07 10:00:00', '2026-12-16' ) ).toBe( 'Dec 7 · 10:00 AM' );
	} );
} );

describe( 'clientSince', () => {
	afterEach( () => {
		document.documentElement.lang = '';
	} );

	it( 'reads the month and year of the first booking', () => {
		expect( clientSince( '2026-11-17 10:00:00', '2026-12-16' ) ).toBe(
			'Client since November 2026',
		);
	} );

	it( 'says when a first booking is still ahead', () => {
		expect( clientSince( '2026-12-18 10:00:00', '2026-12-16' ) ).toBe( 'First booking on Dec 18' );
	} );

	it( 'follows the site locale', () => {
		document.documentElement.lang = 'de-DE';
		expect( clientSince( '2026-11-17 10:00:00', '2026-12-16' ) ).toBe(
			'Client since November 2026',
		);
		document.documentElement.lang = 'ar';
		expect( clientSince( '2026-11-17 10:00:00', '2026-12-16' ) ).not.toContain( 'November' );
	} );
} );

describe( 'params', () => {
	it( 'leaves defaults out', () => {
		expect( exportParams( DEFAULT_QUERY ).toString() ).toBe( '' );
		expect( listParams( { ...DEFAULT_QUERY, page: 1 } ).toString() ).toBe( 'per_page=7' );
	} );

	it( 'sends what differs, with the trimmed search', () => {
		expect(
			listParams( {
				search: ' ana ',
				filter: 'returning',
				sort: 'paid',
				direction: 'desc',
				page: 2,
			} ).toString(),
		).toBe( 'search=ana&filter=returning&sort=paid&direction=desc&page=2&per_page=7' );
	} );

	it( 'steps back to the last page with rows', () => {
		expect( clampedPage( 3, 0, 12 ) ).toBe( 2 );
		expect( clampedPage( 3, 0, 3 ) ).toBe( 1 );
		expect( clampedPage( 2, 3, 10 ) ).toBeNull();
		expect( clampedPage( 1, 0, 0 ) ).toBeNull();
	} );
} );
