import { test, expect } from './support/fixtures';
import type { Page, Route } from '@playwright/test';
import { dayAhead } from './support/dates';
import {
	bookingForm,
	fillDetails,
	openBookingForm,
	pickDay,
	pickDayAndFirstSlot,
	pickService,
	stepHeading,
	submit,
	submitButton,
	timeButtons,
} from './support/booking-form';
import { bookCash, seedMenu, toDetails } from './support/visitor';
import { uniqueEmail, uniqueName } from './support/run-id';
import { findBooking, seedBooking, seedService, setDesign, setOption } from './support/wp';

/** Intercepts the visitor REST endpoint whose route ends with `endpoint` (pretty or ?rest_route= URLs). */
function intercept( page: Page, endpoint: RegExp, handler: ( route: Route ) => unknown ) {
	return page.route( url => endpoint.test( decodeURIComponent( url.toString() ) ), handler );
}

const FIXTURE_HOURS = JSON.stringify(
	Object.fromEntries(
		[ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ].map( day => [
			day,
			[ { start: '09:00:00', end: '17:00:00' } ],
		] ),
	),
);

test.afterEach( () => {
	setDesign( '' );
	setOption( 'allow_customer_cancel', '1' );
	setOption( 'availability', FIXTURE_HOURS );
} );

test( 'the last slot of the day, ending at midnight, can be booked', async ( { customer } ) => {
	setOption( 'availability', FIXTURE_HOURS.replace( /09:00:00/g, '22:00:00' ).replace( /17:00:00/g, '23:59:59' ) );
	const day = dayAhead( 3 );
	await openBookingForm( customer );
	await pickDay( customer, day );
	const last = timeButtons( customer ).filter( { hasText: /^11:30\s?PM$/ } );
	await expect( last ).toHaveCount( 1 );
	await last.click();
	await expect( bookingForm( customer ).getByText( /11:30\s?PM – 12:00\s?AM/ ).filter( { visible: true } ).first() ).toBeVisible();
	const email = uniqueEmail( 'midnight' );
	await bookCash( customer, email );
	expect( findBooking( email ) ).toMatchObject( { status: 'approved', start_local: `${ day.iso } 23:30:00` } );
} );

test( 'a single service opens straight on its times', async ( { customer } ) => {
	await openBookingForm( customer );
	await expect( stepHeading( customer ) ).toHaveText( 'Choose a date & time' );
	await expect( bookingForm( customer ).locator( 'button.service' ) ).toHaveCount( 0 );
} );

test( 'a free service books without any payment choice', async ( { customer } ) => {
	const name = uniqueName( 'Free intro' );
	seedService( { name, price: 0 } );
	await openBookingForm( customer );
	await expect( bookingForm( customer ).locator( 'button.service' ).filter( { hasText: name } ) ).toContainText( 'Free' );
	await pickService( customer, name );
	await pickDayAndFirstSlot( customer, dayAhead( 3 ) );
	await expect( customer.getByRole( 'radio' ) ).toHaveCount( 0 );
	const email = uniqueEmail( 'free' );
	await bookCash( customer, email );
	expect( findBooking( email ) ).toMatchObject( { status: 'approved' } );
} );

test( 'details are validated on blur and on submit, without losing what was typed', async ( { customer } ) => {
	await openBookingForm( customer );
	await toDetails( customer );
	const email = bookingForm( customer ).getByLabel( 'Email' );
	await email.fill( 'not-an-email' );
	await email.blur();
	await expect( bookingForm( customer ).getByText( 'Enter a valid email.' ) ).toBeVisible();
	await expect( email ).toHaveAttribute( 'aria-invalid', 'true' );
	await submit( customer );
	await expect( bookingForm( customer ).getByLabel( 'Full name' ) ).toBeFocused();
	await expect( email ).toHaveValue( 'not-an-email' );
} );

test( 'a time taken meanwhile sends the visitor back to the times with their details kept', async ( { customer } ) => {
	await openBookingForm( customer );
	const day = dayAhead( 4 );
	const time = await pickDayAndFirstSlot( customer, day );
	const email = uniqueEmail( 'conflict' );
	await fillDetails( customer, { name: 'E2E Conflict', phone: '5550111', email } );

	const [ hour, rest ] = time.split( ':' );
	const minutes = rest.slice( 0, 2 );
	const pm = /PM/.test( rest ) && hour !== '12';
	const hh = String( ( Number( hour ) % 12 ) + ( pm ? 12 : 0 ) ).padStart( 2, '0' );
	seedBooking( uniqueEmail( 'taken' ), day.iso, `${ hh }:${ minutes }` );

	await submit( customer );
	await expect( stepHeading( customer ) ).toHaveText( 'Choose a date & time' );
	await expect( bookingForm( customer ).getByText( 'That time was just booked.', { exact: false } ) ).toBeVisible();
	await expect( timeButtons( customer ).filter( { hasText: new RegExp( `^${ time }$` ) } ) ).toHaveCount( 0 );
	await timeButtons( customer ).first().click();
	await expect( bookingForm( customer ).getByLabel( 'Email' ) ).toHaveValue( email );
	expect( findBooking( email ) ).toBeNull();
} );

test( 'a refused booking says why inline and keeps the form', async ( { customer } ) => {
	await intercept( customer, /bookings\/book/, route =>
		route.fulfill( { status: 422, contentType: 'application/json', body: JSON.stringify( { message: 'That email address is blocked.' } ) } ),
	);
	await openBookingForm( customer );
	await toDetails( customer );
	await fillDetails( customer, { name: 'E2E Refused', phone: '5550112', email: uniqueEmail( 'refused' ) } );
	await submit( customer );
	await expect( bookingForm( customer ).getByRole( 'alert' ) ).toContainText( 'That email address is blocked.' );
	await expect( stepHeading( customer ) ).toHaveText( 'Your details' );
	await expect( submitButton( customer ) ).toBeEnabled();
} );

test( 'a double click books once', async ( { customer } ) => {
	let posts = 0;
	await intercept( customer, /bookings\/book/, async route => {
		posts++;
		await new Promise( resolve => setTimeout( resolve, 400 ) );
		await route.continue();
	} );
	await openBookingForm( customer );
	await toDetails( customer, undefined, 5 );
	const email = uniqueEmail( 'double' );
	await fillDetails( customer, { name: 'E2E Double', phone: '5550113', email } );
	await submitButton( customer ).dblclick();
	await expect( bookingForm( customer ).getByRole( 'button', { name: 'Confirming…' } ) ).toHaveAttribute( 'aria-busy', 'true' );
	await expect( stepHeading( customer ) ).toHaveText( 'You’re booked!' );
	expect( posts ).toBe( 1 );
} );

test( 'services that fail to load can be retried', async ( { customer } ) => {
	let fail = true;
	await intercept( customer, /all_booking_types/, route =>
		fail ? route.fulfill( { status: 500, body: '{}' } ) : route.continue(),
	);
	await customer.goto( '/book/' );
	await expect( stepHeading( customer ) ).toHaveText( 'Couldn’t load services' );
	fail = false;
	await bookingForm( customer ).getByRole( 'button', { name: 'Try again' } ).click();
	await expect( stepHeading( customer ) ).toHaveText( 'Choose a date & time' );
} );

test( 'times that fail to load can be retried', async ( { customer } ) => {
	let fail = true;
	await intercept( customer, /bookings\/slots/, route =>
		fail ? route.fulfill( { status: 500, body: '{}' } ) : route.continue(),
	);
	await customer.goto( '/book/' );
	await expect( bookingForm( customer ).getByText( 'Couldn’t load times' ) ).toBeVisible();
	fail = false;
	await bookingForm( customer ).getByRole( 'button', { name: 'Try again' } ).click();
	await expect( timeButtons( customer ).first() ).toBeVisible();
} );

test( 'with no services the form says whom to contact', async ( { customer } ) => {
	await intercept( customer, /all_booking_types/, route =>
		route.fulfill( { status: 200, contentType: 'application/json', body: '[]' } ),
	);
	await customer.goto( '/book/' );
	await expect( stepHeading( customer ) ).toHaveText( 'No services available' );
	await expect( bookingForm( customer ).getByText( 'Contact E2E Studio to arrange a booking.' ) ).toBeVisible();
} );

test( 'a slow stylesheet never shows an unstyled form', async ( { customer } ) => {
	await customer.route( /build\/frontend\.css/, async route => {
		await new Promise( resolve => setTimeout( resolve, 1500 ) );
		await route.continue();
	} );
	await customer.goto( '/book/', { waitUntil: 'commit' } );
	const container = bookingForm( customer ).locator( '.container' );
	await expect( container ).toBeAttached();
	expect( await container.evaluate( node => ( node as HTMLElement ).hidden ) ).toBe( true );
	await expect( stepHeading( customer ) ).toBeVisible();
	expect( await stepHeading( customer ).evaluate( node => getComputedStyle( node ).fontFamily ) ).toContain( 'SoloInter' );
} );

test( 'cancelling online can be closed by the owner', async ( { customer } ) => {
	setOption( 'allow_customer_cancel', '0' );
	const booking = seedBooking( uniqueEmail( 'nocancel' ), dayAhead( 3 ).iso, '10:00' );
	await customer.goto( booking.manage_url );
	await expect( stepHeading( customer ) ).toHaveText( 'Your appointment' );
	await expect( bookingForm( customer ).getByRole( 'button', { name: 'Cancel booking' } ) ).toHaveCount( 0 );
	await expect( bookingForm( customer ).getByText( /^Contact .+ for help with your booking\.$/ ) ).toBeVisible();
} );

test( 'an unknown manage link says the booking was not found', async ( { customer } ) => {
	await customer.goto( '/book/?sb_manage=not-a-real-token' );
	await expect( stepHeading( customer ) ).toHaveText( 'We couldn’t find this booking' );
} );

test( 'a cancel refused by the server explains itself and keeps the booking view', async ( { customer } ) => {
	const booking = seedBooking( uniqueEmail( 'cancel422' ), dayAhead( 3 ).iso, '11:00' );
	await intercept( customer, /manage\/[^/]+\/cancel/, route =>
		route.fulfill( { status: 422, contentType: 'application/json', body: JSON.stringify( { message: 'Online cancelling has closed.' } ) } ),
	);
	await customer.goto( booking.manage_url );
	await bookingForm( customer ).getByRole( 'button', { name: 'Cancel booking' } ).click();
	await bookingForm( customer ).getByRole( 'button', { name: 'Yes, cancel booking' } ).click();
	await expect( bookingForm( customer ).getByRole( 'alert' ) ).toContainText( 'Online cancelling has closed.' );
} );

for ( const design of [ 'bloom', 'tempo' ] as const ) {
	test( `${ design }: the journey books and returns to the start`, async ( { customer } ) => {
		setDesign( design );
		seedMenu();
		await openBookingForm( customer );
		await toDetails( customer );
		await bookCash( customer, uniqueEmail( `journey-${ design }` ) );
		await bookingForm( customer ).getByRole( 'button', { name: 'Book another' } ).click();
		await expect( stepHeading( customer ) ).toHaveText( design === 'tempo' ? 'Book a time' : 'Book a session' );
	} );
}
