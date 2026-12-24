import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import { dayAhead } from './support/dates';
import { runId, uniqueEmail } from './support/run-id';
import { findBooking, resetData, seedBooking, seedBookingAt, seedClientBooking, setOption } from './support/wp';

const BOOKINGS_URL = '/wp-admin/admin.php?page=solo-booking#/bookings';
const LIST_REQUEST = /solo-booking(\/|%2F)v1(\/|%2F)bookings(\?|&|$)/;
const SCHEDULE_REQUEST = /solo-booking(\/|%2F)v1(\/|%2F)bookings(\/|%2F)schedule/;

const shortDay = ( iso: string ) =>
	new Intl.DateTimeFormat( 'en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' } ).format(
		new Date( `${ iso }T12:00:00Z` )
	);

async function open( page: Page ): Promise< void > {
	await page.goto( BOOKINGS_URL );
	await expect( page.getByRole( 'heading', { level: 1, name: 'Bookings' } ) ).toBeVisible();
}

async function search( page: Page, text: string ): Promise< void > {
	await page.getByLabel( 'Search bookings' ).fill( text );
}

const rows = ( page: Page ) => page.locator( '[data-booking]' );
const times = ( dialog: Locator ) => dialog.getByRole( 'region', { name: 'Available times' } ).getByRole( 'button' );

async function axe( page: Page ): Promise< string[] > {
	const scope = () => new AxeBuilder( { page } ).include( '#solo-booking' ).include( '#solo-booking-portal' );
	const all = await scope().disableRules( [ 'label-content-name-mismatch' ] ).analyze();
	// Day tracks are named "Mon, Dec 14, 3 bookings" (spec) while showing "Mon 14 3"; see design.md deviations.
	const names = await scope().exclude( '[data-date]' ).withRules( [ 'label-content-name-mismatch' ] ).analyze();
	return [ ...all.violations, ...names.violations ].map(
		v => `${ v.id }: ${ v.nodes.map( n => n.target.join( ' ' ) ).join( ', ' ) }`
	);
}

test.describe( 'bookings agenda', () => {
	test( 'tabs, search, filters, chips and pagination run on the server', async ( { page } ) => {
		for ( let i = 1; i <= 7; i++ ) {
			seedBooking( uniqueEmail( `agenda-${ i }` ), dayAhead( 2 + i ).iso, '10:00' );
		}
		seedBookingAt( uniqueEmail( 'agenda-pending' ), 60 * 24 * 12, { status: 'pending' } );

		await open( page );
		await expect( page.locator( '[data-page-header] p' ) ).toHaveText( /\d+ upcoming · \d+ today/ );
		await search( page, `${ runId }-agenda` );
		await expect( page.getByRole( 'status' ).filter( { hasText: '1–6 of 8 bookings' } ) ).toBeVisible();
		await expect( rows( page ) ).toHaveCount( 6 );
		await page.getByRole( 'button', { name: 'Next page' } ).click();
		await expect( page.getByRole( 'status' ).filter( { hasText: '7–8 of 8 bookings' } ) ).toBeVisible();
		await expect( rows( page ) ).toHaveCount( 2 );

		const pendingTab = page.getByRole( 'group', { name: 'Booking views' } ).getByRole( 'button', { name: /^Pending/ } );
		await expect( pendingTab ).toHaveAccessibleName( /Pending\s*\d+/ );
		await pendingTab.click();
		await expect( rows( page ) ).toHaveCount( 1 );
		await expect( rows( page ).first() ).toContainText( 'Pending' );

		const toggle = page.getByRole( 'button', { name: 'Filter bookings' } );
		await toggle.click();
		await expect( toggle ).toHaveAttribute( 'aria-expanded', 'true' );
		await page.locator( '#sb-filter-box' ).getByLabel( 'Status' ).selectOption( 'cancelled' );
		await expect( page.getByRole( 'group', { name: 'Booking views' } ).getByRole( 'button', { name: 'All' } ) ).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await expect( page.getByText( 'No matching bookings' ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: 'Export CSV' } ) ).toBeDisabled();

		await toggle.click();
		await page.getByRole( 'button', { name: 'Remove Cancelled filter' } ).click();
		await expect( toggle ).toBeFocused();
		await expect( rows( page ) ).toHaveCount( 6 );
		await expect( page.getByRole( 'button', { name: 'Export CSV' } ) ).toBeEnabled();

		await toggle.click();
		await page.locator( '#sb-filter-box' ).getByRole( 'button', { name: 'Reset' } ).click();
		await expect( page.getByLabel( 'Search bookings' ) ).toHaveValue( '' );
		await expect( page.getByRole( 'group', { name: 'Booking views' } ).getByRole( 'button', { name: 'Upcoming' } ) ).toHaveAttribute(
			'aria-pressed',
			'true'
		);
	} );

	test( 'the booking dialog shows payment details, confirms in place and returns focus', async ( { page } ) => {
		const email = uniqueEmail( 'dialog' );
		const paidEmail = uniqueEmail( 'dialog-paid' );
		seedBooking( email, dayAhead( 3 ).iso, '11:00' );
		seedBooking( paidEmail, dayAhead( 3 ).iso, '12:00', true );

		await open( page );
		await search( page, email );
		await expect( rows( page ) ).toHaveCount( 1 );
		const row = rows( page ).first();
		await row.click();
		const dialog = page.getByRole( 'dialog', { name: 'Booking details' } );
		await expect( dialog ).toContainText( '$10 · Deposit unpaid' );
		await expect( dialog ).toContainText( 'Cash' );
		await expect( dialog.getByRole( 'button', { name: 'Mark as paid' } ) ).toBeVisible();
		await expect( dialog.getByRole( 'button', { name: 'Confirm booking' } ) ).toHaveCount( 0 );
		expect( await axe( page ) ).toEqual( [] );

		await dialog.getByRole( 'button', { name: 'Delete' } ).click();
		await expect( page.getByRole( 'dialog', { name: 'Delete booking?' } ) ).toBeVisible();
		await page.getByRole( 'button', { name: 'Back' } ).click();
		await expect( dialog.getByRole( 'button', { name: 'Delete' } ) ).toBeFocused();

		await page.keyboard.press( 'Escape' );
		await expect( dialog ).toBeHidden();
		await expect( row ).toBeFocused();

		await row.click();
		await dialog.getByRole( 'button', { name: 'Cancel booking' } ).click();
		const confirm = page.getByRole( 'dialog', { name: 'Cancel booking?' } );
		await confirm.getByRole( 'button', { name: 'Cancel booking' } ).click();
		await expect( confirm ).toBeHidden();
		await expect( page.getByText( 'Booking cancelled' ).first() ).toBeVisible();
		await expect( page.getByText( 'No matching bookings' ) ).toBeVisible();
		expect( findBooking( email )?.status ).toBe( 'cancelled' );

		// The page is still usable after the dialog closed.
		await search( page, paidEmail );
		await rows( page ).first().click();
		await expect( dialog ).toContainText( 'Deposit paid' );
		await expect( dialog.getByRole( 'button', { name: 'Delete' } ) ).toHaveCount( 0 );
		await dialog.getByRole( 'button', { name: 'Edit booking' } ).click();
		const edit = page.getByRole( 'dialog', { name: 'Edit booking' } );
		await expect( edit.getByLabel( 'Service' ) ).toBeDisabled();
		await expect( edit ).toContainText( 'For another service, cancel this booking and add a new one.' );
	} );

	test( 'the balance is recorded from the dialog, once, in the currency of the booking', async ( { page } ) => {
		const email = uniqueEmail( 'balance' );
		const { id } = seedClientBooking( email, 60 * 24 * 6, { price: 12000, paid: 3000, currency: 'EUR' } );
		await open( page );
		await search( page, email );
		const row = rows( page ).first();
		await expect( row ).toContainText( '€120' );
		await row.click();

		const dialog = page.getByRole( 'dialog', { name: 'Booking details' } );
		await expect( dialog ).toContainText( '€30 · Deposit paid' );
		await expect( dialog ).toContainText( 'Remaining balance€90' );
		await expect( dialog ).toContainText( 'Added by you' );
		await expect( dialog.getByRole( 'button', { name: 'Delete' } ) ).toHaveCount( 0 );
		expect( await axe( page ) ).toEqual( [] );

		const record = dialog.getByRole( 'button', { name: 'Record balance' } );
		await record.focus();
		await page.keyboard.press( 'Enter' );
		const confirm = page.getByRole( 'dialog', { name: 'Record balance?' } );
		await expect( confirm ).toContainText( 'Record €90 received in cash?' );
		await expect( confirm.getByRole( 'button', { name: 'Back' } ) ).toBeFocused();
		await page.keyboard.press( 'Enter' );
		await expect( record ).toBeFocused();

		// Recorded in another tab meanwhile: the server refuses and the dialog says so.
		await record.click();
		await page.route( /bookings(\/|%2F)\d+(\/|%2F)balance/, route =>
			route.fulfill( { status: 422, json: { success: false, message: 'There is no balance to record for this booking.', errors: [] } } )
		);
		await confirm.getByRole( 'button', { name: 'Record balance' } ).click();
		await expect( confirm.getByRole( 'alert' ) ).toContainText( 'There is no balance to record' );
		await page.unroute( /bookings(\/|%2F)\d+(\/|%2F)balance/ );

		await confirm.getByRole( 'button', { name: 'Record balance' } ).click();
		await expect( confirm ).toBeHidden();
		await expect( page.getByText( 'Balance recorded' ).first() ).toBeVisible();

		await page.locator( `[data-booking="${ id }"]` ).click();
		await expect( dialog ).toContainText( '€120 · Paid' );
		await expect( dialog ).not.toContainText( 'Remaining balance' );
		await expect( record ).toHaveCount( 0 );

		await page.goto( '/wp-admin/admin.php?page=solo-booking#/payments' );
		await page.getByLabel( 'Search by client, service, method or reference' ).fill( email );
		await expect( page.locator( '[data-payment]' ).filter( { hasText: '€90' } ).first() ).toContainText( 'Balance' );
		await expect( page.locator( '[data-payment]' ).filter( { hasText: '€30' } ).first() ).toContainText( 'Deposit' );
	} );

	test( 'the balance can be recorded on a phone', async ( { page } ) => {
		await page.setViewportSize( { width: 390, height: 844 } );
		const email = uniqueEmail( 'balance-phone' );
		seedClientBooking( email, 60 * 24 * 6, { price: 12000, paid: 3000 } );
		await open( page );
		await search( page, email );
		await rows( page ).first().click();
		const dialog = page.getByRole( 'dialog', { name: 'Booking details' } );
		await dialog.getByRole( 'button', { name: 'Record balance' } ).click();
		const confirm = page.getByRole( 'dialog', { name: 'Record balance?' } );
		expect( await confirm.evaluate( el => el.scrollWidth <= el.clientWidth ) ).toBe( true );
		await confirm.getByRole( 'button', { name: 'Record balance' } ).click();
		await expect( page.getByText( 'Balance recorded' ).first() ).toBeVisible();
	} );

	test( 'an unpaid booking can be deleted', async ( { page } ) => {
		const email = uniqueEmail( 'drop' );
		seedBooking( email, dayAhead( 5 ).iso, '09:00' );
		await open( page );
		await search( page, email );
		await rows( page ).first().click();
		await page.getByRole( 'dialog', { name: 'Booking details' } ).getByRole( 'button', { name: 'Delete' } ).click();
		await page.getByRole( 'dialog', { name: 'Delete booking?' } ).getByRole( 'button', { name: 'Delete booking' } ).click();
		await expect( page.getByText( 'Booking deleted' ).first() ).toBeVisible();
		await expect( rows( page ) ).toHaveCount( 0 );
		expect( findBooking( email ) ).toBeNull();
	} );

	test( 'a time taken while the form is open keeps the details and offers the rest', async ( { page } ) => {
		const day = dayAhead( 6 );
		const email = uniqueEmail( 'conflict' );
		await open( page );
		await page.getByRole( 'button', { name: 'New booking', exact: true } ).first().click();
		const dialog = page.getByRole( 'dialog', { name: 'New booking' } );
		expect( await axe( page ) ).toEqual( [] );
		await dialog.getByLabel( 'Date' ).fill( day.iso );
		await times( dialog ).filter( { hasText: '9:00 AM' } ).click();
		await dialog.getByLabel( 'Client name' ).fill( 'Sam Rivera' );
		await dialog.getByLabel( 'Email', { exact: true } ).fill( email );
		await dialog.getByLabel( 'Phone' ).fill( '+1 202 555 0140' );
		await dialog.getByRole( 'switch', { name: 'Email the client' } ).click();

		seedBooking( uniqueEmail( 'conflict-taker' ), day.iso, '09:00' );
		await dialog.getByRole( 'button', { name: 'Add booking' } ).click();
		await expect( dialog.getByRole( 'alert' ).filter( { hasText: '9:00 AM is no longer available' } ) ).toBeVisible();
		await expect( dialog.getByLabel( 'Client name' ) ).toHaveValue( 'Sam Rivera' );
		await expect( times( dialog ).filter( { hasText: /^9:00 AM$/ } ) ).toHaveCount( 0 );

		await times( dialog ).filter( { hasText: '9:30 AM' } ).click();
		await dialog.getByRole( 'button', { name: 'Add booking' } ).click();
		await expect( dialog ).toBeHidden();
		await expect( page.getByText( 'Booking added' ).first() ).toBeVisible();
		const created = findBooking( email );
		expect( created?.start_local ).toBe( `${ day.iso } 09:30:00` );
		await expect( page.locator( `[data-booking="${ created?.id }"]` ) ).toBeFocused();
	} );

	test( 'rescheduling lands on the booking in the agenda', async ( { page } ) => {
		const email = uniqueEmail( 'move' );
		const { id } = seedBooking( email, dayAhead( 4 ).iso, '10:00' );
		const target = dayAhead( 21 );
		await open( page );
		await search( page, email );
		await rows( page ).first().click();
		await page.getByRole( 'button', { name: 'Edit booking' } ).click();
		const edit = page.getByRole( 'dialog', { name: 'Edit booking' } );
		await expect( times( edit ).filter( { hasText: /^10:00 AM$/ } ) ).toHaveAttribute( 'aria-pressed', 'true' );
		await edit.getByLabel( 'Date' ).fill( target.iso );
		await times( edit ).filter( { hasText: /^2:00 PM$/ } ).click();
		await edit.getByRole( 'button', { name: 'Save changes' } ).click();
		await expect( page.getByText( 'Changes saved' ).first() ).toBeVisible();
		await expect( page.locator( `[data-booking="${ id }"]` ) ).toBeFocused();
		expect( findBooking( email )?.start_local ).toBe( `${ target.iso } 14:00:00` );
	} );

	test( 'closed and empty days, Next available day and Jump to date', async ( { page } ) => {
		// Weekdays only, so the next Saturday is closed.
		const hours: Record< string, Array< { start: string; end: string } > > = {};
		for ( const day of [ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ] ) {
			hours[ day ] = [ 'saturday', 'sunday' ].includes( day ) ? [] : [ { start: '09:00:00', end: '17:00:00' } ];
		}
		setOption( 'availability', JSON.stringify( hours ) );
		try {
			let offset = 2;
			while ( new Date( `${ dayAhead( offset ).iso }T12:00:00Z` ).getUTCDay() !== 6 ) {
				offset++;
			}
			const saturday = dayAhead( offset );
			const monday = dayAhead( offset + 2 );
			seedBooking( uniqueEmail( 'keep-busy' ), dayAhead( offset - 1 ).iso, '10:00' );

			await open( page );
			const range = page.getByRole( 'button', { name: /^Jump to date/ } );
			await range.click();
			await page.getByRole( 'dialog', { name: 'Jump to date' } ).getByLabel( 'Date' ).fill( saturday.iso );
			await page.getByRole( 'button', { name: 'Show bookings' } ).click();
			await expect( page.getByText( `Closed on ${ shortDay( saturday.iso ) }` ) ).toBeVisible();
			await expect( range ).toBeFocused();
			await expect( page.getByRole( 'button', { name: `${ shortDay( saturday.iso ) }, Closed` } ) ).toHaveAttribute(
				'aria-pressed',
				'true'
			);
			await expect( page.locator( '#solo-booking main, #solo-booking' ).getByRole( 'button', { name: 'Back to upcoming' } ) ).toBeVisible();
			// A closed day is on screen: its muted track label must still pass contrast.
			expect( await axe( page ) ).toEqual( [] );

			await range.click();
			await page.getByRole( 'dialog', { name: 'Jump to date' } ).getByLabel( 'Date' ).fill( monday.iso );
			await page.getByRole( 'button', { name: 'Show bookings' } ).click();
			await expect( page.getByText( `No bookings on ${ shortDay( monday.iso ) }` ) ).toBeVisible();
			await page.getByRole( 'region', { name: 'Bookings list' } ).getByRole( 'button', { name: 'New booking' } ).click();
			const dialog = page.getByRole( 'dialog', { name: 'New booking' } );
			await expect( dialog.getByLabel( 'Date' ) ).toHaveValue( monday.iso );

			await dialog.getByLabel( 'Date' ).fill( saturday.iso );
			await expect( dialog.getByText( 'No open times on this date.' ) ).toBeVisible();
			await dialog.getByRole( 'button', { name: 'Next available day' } ).click();
			await expect( dialog.getByLabel( 'Date' ) ).toHaveValue( monday.iso );
			await expect( times( dialog ).first() ).toBeVisible();
		} finally {
			resetData( 'fixture' );
		}
	} );

	test( 'the week panel selects days, moves weeks and explains blocks', async ( { page } ) => {
		const today = dayAhead( 0 );
		seedBookingAt( uniqueEmail( 'week' ), 60 * 24 * 7, { name: 'Jordan Ellis' } );
		await open( page );

		const track = page.getByRole( 'button', { name: new RegExp( `^${ shortDay( today.iso ) }, ` ) } );
		await track.click();
		await expect( track ).toHaveAttribute( 'aria-pressed', 'true' );
		await expect( page.getByRole( 'group', { name: 'Booking views' } ).getByRole( 'button', { name: 'All' } ) ).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await track.click();
		await expect( track ).toHaveAttribute( 'aria-pressed', 'false' );

		const panel = page.getByRole( 'complementary', { name: 'Weekly schedule' } );
		await page.getByRole( 'button', { name: 'Next week' } ).click();
		await expect( panel.getByRole( 'heading', { name: 'Next week' } ) ).toBeVisible();
		const block = panel.locator( '.sb-bk-block[data-kind="approved"]' ).first();
		await block.hover();
		await expect( page.getByRole( 'tooltip' ) ).toContainText( '· Jordan Ellis' );

		await panel.getByRole( 'button', { name: 'Today' } ).click();
		await expect( panel.getByRole( 'heading', { name: 'This week' } ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: `Remove ${ shortDay( today.iso ) } filter` } ) ).toBeVisible();
		await track.focus();
		await expect( page.getByRole( 'tooltip' ) ).toContainText( shortDay( today.iso ) );
		expect( await axe( page ) ).toEqual( [] );
	} );

	test( 'a failed load offers Try again; a failed week stays in its panel', async ( { page } ) => {
		seedBooking( uniqueEmail( 'retry' ), dayAhead( 3 ).iso, '10:00' );
		await page.route( LIST_REQUEST, route => route.abort() );
		await page.route( SCHEDULE_REQUEST, route => route.abort() );
		await page.goto( BOOKINGS_URL );
		await expect( page.getByText( "We couldn't load bookings" ) ).toBeVisible( { timeout: 20_000 } );
		await page.unroute( LIST_REQUEST );
		await page.getByRole( 'button', { name: 'Try again' } ).click();
		await expect( page.getByRole( 'heading', { level: 1, name: 'Bookings' } ) ).toBeFocused();
		await expect( page.getByText( 'Bookings loaded' ).first() ).toBeVisible();
		await expect( page.getByText( "We couldn't load this week" ) ).toBeVisible( { timeout: 20_000 } );
		await expect( rows( page ).first() ).toBeVisible();
	} );

	test( 'a site with no bookings shows the clear calendar', async ( { page } ) => {
		await page.route( LIST_REQUEST, route =>
			route.fulfill( {
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify( {
					success: true,
					data: {
						results: [],
						total: 0,
						limit: 6,
						count: 0,
						current_page: 1,
						today: dayAhead( 0 ).iso,
						summary: { upcoming: 0, today: 0, pending: 0, all: 0 },
					},
				} ),
			} )
		);
		await open( page );
		await expect( page.getByText( 'Your calendar is clear' ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: 'Booking page' } ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: 'Export CSV' } ) ).toHaveCount( 0 );
		await expect( page.getByRole( 'button', { name: 'New booking' } ) ).toHaveCount( 1 );
	} );
} );
