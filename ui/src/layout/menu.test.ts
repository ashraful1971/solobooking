// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { routeToSubmenuHref, screenTitle } from './menu';

describe( 'routeToSubmenuHref', () => {
	it.each( [
		[ '/dashboard', 'admin.php?page=solo-booking#/dashboard' ],
		[ '/bookings', 'admin.php?page=solo-booking#/bookings' ],
		[ '/clients', 'admin.php?page=solo-booking#/clients' ],
		[ '/booking_types', 'admin.php?page=solo-booking#/booking_types' ],
		[ '/payments', 'admin.php?page=solo-booking#/payments' ],
		[ '/settings', 'admin.php?page=solo-booking#/settings' ],
	] )( 'maps %s to its own submenu item', ( route, href ) => {
		expect( routeToSubmenuHref( route ) ).toBe( href );
	} );

	it( 'maps the legacy #/options route to Settings', () => {
		expect( routeToSubmenuHref( '/options' ) ).toBe( 'admin.php?page=solo-booking#/settings' );
	} );

	it( 'uses the first segment of nested routes', () => {
		expect( routeToSubmenuHref( '/bookings/42' ) ).toBe( 'admin.php?page=solo-booking#/bookings' );
		expect( routeToSubmenuHref( '/settings/availability/time-off' ) ).toBe(
			'admin.php?page=solo-booking#/settings',
		);
	} );

	it( 'falls back to the dashboard for the root and unknown routes', () => {
		expect( routeToSubmenuHref( '/' ) ).toBe( 'admin.php?page=solo-booking#/dashboard' );
		expect( routeToSubmenuHref( '/nope' ) ).toBe( 'admin.php?page=solo-booking#/dashboard' );
	} );
} );

describe( 'screenTitle', () => {
	it( 'prefixes the screen to the original WP admin title', () => {
		expect( screenTitle( 'Bookings', 'Solo Booking ‹ My Site — WordPress' ) ).toBe(
			'Bookings ‹ Solo Booking ‹ My Site — WordPress',
		);
	} );

	it( 'keeps the original title when the screen is unknown', () => {
		expect( screenTitle( '', 'Solo Booking ‹ My Site — WordPress' ) ).toBe(
			'Solo Booking ‹ My Site — WordPress',
		);
	} );
} );
