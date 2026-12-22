import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import { EMAIL_PREFIX, runId } from './support/run-id';
import { deleteServices, purgeBookings, run, seedClientBooking, type ClientBookingOptions } from './support/wp';

const CLIENTS_URL = '/wp-admin/admin.php?page=solo-booking#/clients';
const DAY = 60 * 24;
const CLIENTS_LIST = /solo-booking(\/|%2F)v1(\/|%2F)clients(\?|&|$)/;
const CLIENTS_PROFILE = /solo-booking(\/|%2F)v1(\/|%2F)clients(\/|%2F)profile/;
const CLIENTS_EXPORT = /solo-booking(\/|%2F)v1(\/|%2F)clients(\/|%2F)export/;

/** A client email unique to this run; `tag` keeps groups of tests apart in searches. */
const mail = ( tag: string, who: string ) => `${ EMAIL_PREFIX }${ runId }-${ tag }-${ who }@example.test`;

const seed = ( tag: string, who: string, minutes: number, options: ClientBookingOptions = {} ) =>
	seedClientBooking( mail( tag, who ), minutes, options );

const rows = ( page: Page ) => page.locator( '.sb-cl-row' );
const profile = ( page: Page ) => page.getByRole( 'complementary', { name: 'Selected client' } );
const search = ( page: Page ) => page.getByRole( 'searchbox', { name: 'Search by name, email or phone' } );
const pager = ( page: Page ) => page.getByRole( 'navigation', { name: 'Pagination' } );

async function open( page: Page, term?: string ) {
	await page.goto( CLIENTS_URL );
	await expect( page.getByRole( 'heading', { level: 1, name: 'Clients' } ) ).toBeVisible();
	if ( term ) {
		await search( page ).fill( term );
	}
}

async function axe( page: Page ): Promise< string[] > {
	// Dialog and overlay fades blend text mid-animation; scan the settled state.
	await page.evaluate( () => Promise.all( document.getAnimations().map( animation => animation.finished.catch( () => undefined ) ) ) );
	const results = await new AxeBuilder( { page } )
		.include( '#solo-booking' )
		.include( '#solo-booking-portal' )
		// The shared Radix toast list (li role=status) is a C1 issue, scanned out until it is fixed there.
		.exclude( '[aria-label^="Notifications"]' )
		.analyze();
	return results.violations.map( v => `${ v.id }: ${ v.nodes.map( n => n.target.join( ' ' ) ).join( ', ' ) }` );
}

async function expectNoHorizontalOverflow( page: Page ): Promise< void > {
	const { documentWidth, viewportWidth } = await page.evaluate( () => ( {
		documentWidth: document.documentElement.scrollWidth,
		viewportWidth: window.innerWidth,
	} ) );
	expect( documentWidth ).toBeLessThanOrEqual( viewportWidth + 1 );
}

const emailsOf = async ( list: Locator ) =>
	( await list.evaluateAll( items => items.map( item => item.getAttribute( 'data-client' ) ) ) ) as string[];

test.afterAll( () => {
	purgeBookings( `${ EMAIL_PREFIX }${ runId }` );
	deleteServices( `E2E ${ runId }` );
} );

test.describe( 'clients directory', () => {
	test( 'one client per email in any case; search by email, name and digits; profile newest first', async ( {
		page,
	} ) => {
		const tag = 'group';
		seedClientBooking( mail( tag, 'Mixed' ), -2 * DAY, { name: `${ runId } Old Name`, phone: '(555) 010-1' } );
		seedClientBooking( mail( tag, 'mixed' ), 3 * DAY, { name: `${ runId } Mixed Case` } );
		seed( tag, 'other', 4 * DAY, { name: `${ runId } Other`, phone: '777' } );

		await open( page, `${ runId }-${ tag }-mixed` );
		await expect( rows( page ) ).toHaveCount( 1 );
		const row = rows( page ).first();
		await expect( row ).toContainText( `${ runId } Mixed Case` );
		await expect( row.locator( '.sb-cl-count' ) ).toHaveText( '2' );

		await search( page ).fill( `${ runId } Old` );
		await expect( rows( page ) ).toHaveCount( 1 );
		await search( page ).fill( '5550101' );
		await expect( rows( page ).filter( { hasText: `${ runId } Mixed Case` } ) ).toHaveCount( 1 );

		await search( page ).fill( `${ runId }-${ tag }` );
		await expect( rows( page ) ).toHaveCount( 2 );
		await rows( page ).filter( { hasText: 'Mixed Case' } ).click();
		await expect( rows( page ).filter( { hasText: 'Mixed Case' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
		await expect( profile( page ).getByRole( 'heading', { name: `${ runId } Mixed Case` } ) ).toBeVisible();
		await expect( profile( page ) ).toContainText( 'Bookings (2)' );
		const visits = profile( page ).locator( '[data-visit]' );
		await expect( visits ).toHaveCount( 2 );
		// The upcoming booking first, then the past one.
		await expect( visits.first() ).toContainText( 'Confirmed' );
		expect( await axe( page ) ).toEqual( [] );
	} );

	test( 'filters, search and paging run on the server; changes reset the page', async ( { page } ) => {
		const tag = 'pages';
		// c1–c8 return (two past bookings each); c9 only has an upcoming one.
		for ( let i = 1; i <= 8; i++ ) {
			seed( tag, `c${ i }`, -( 10 + i ) * DAY, { name: `${ runId } P${ i }`, paid: i * 100 } );
			seed( tag, `c${ i }`, -( 20 + i ) * DAY, { name: `${ runId } P${ i }` } );
		}
		seed( tag, 'c9', 5 * DAY, { name: `${ runId } P9` } );

		await open( page, `${ runId }-${ tag }` );
		await expect( pager( page ) ).toContainText( '1–7 of 9 clients' );
		await expect( pager( page ) ).toContainText( '1 / 2' );
		await expect( rows( page ).first() ).toHaveAttribute( 'aria-pressed', 'true' );

		await pager( page ).getByRole( 'button', { name: 'Next page' } ).click();
		await expect( rows( page ) ).toHaveCount( 2 );
		await expect( rows( page ).first() ).toHaveAttribute( 'aria-pressed', 'true' );

		const filters = page.getByRole( 'group', { name: 'Filter clients' } );
		await filters.getByRole( 'button', { name: 'Returning' } ).click();
		await expect( filters.getByRole( 'button', { name: 'Returning' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
		await expect( pager( page ) ).toContainText( '1–7 of 8 clients' );
		await expect( rows( page ).first() ).toHaveAttribute( 'aria-pressed', 'true' );

		await filters.getByRole( 'button', { name: 'No next booking' } ).click();
		await expect( pager( page ) ).toContainText( '1–7 of 8 clients' );
		await expect( rows( page ).filter( { hasText: `${ runId } P9` } ) ).toHaveCount( 0 );
	} );

	test( 'sorting: default next ascending, toggles, paid starts descending, by keyboard', async ( { page } ) => {
		const tag = 'sort';
		seed( tag, 'soon', 1 * DAY, { name: `${ runId } Soon`, paid: 100 } );
		seed( tag, 'later', 9 * DAY, { name: `${ runId } Later`, paid: 900 } );
		seed( tag, 'none', -3 * DAY, { name: `${ runId } None`, paid: 500 } );

		await open( page, `${ runId }-${ tag }` );
		const sorts = page.getByRole( 'group', { name: 'Sort clients' } );
		const next = sorts.getByRole( 'button', { name: /^Sort by Next booking/ } );
		await expect( next ).toHaveAccessibleName( 'Sort by Next booking, currently ascending' );
		await expect.poll( () => emailsOf( rows( page ) ) ).toEqual( [
			mail( tag, 'soon' ),
			mail( tag, 'later' ),
			mail( tag, 'none' ),
		] );

		await next.click();
		await expect( next ).toHaveAccessibleName( 'Sort by Next booking, currently descending' );
		await expect.poll( () => emailsOf( rows( page ) ) ).toEqual( [
			mail( tag, 'later' ),
			mail( tag, 'soon' ),
			mail( tag, 'none' ),
		] );

		const paid = sorts.getByRole( 'button', { name: /^Sort by Total paid/ } );
		await paid.focus();
		await page.keyboard.press( 'Space' );
		await expect( paid ).toHaveAccessibleName( 'Sort by Total paid, currently descending' );
		await expect( paid ).toContainText( '↓' );
		await expect.poll( () => emailsOf( rows( page ) ) ).toEqual( [
			mail( tag, 'later' ),
			mail( tag, 'none' ),
			mail( tag, 'soon' ),
		] );
	} );

	test( 'Returning explains itself on keyboard focus', async ( { page } ) => {
		seed( 'hint', 'ana', DAY, { name: `${ runId } Hint` } );
		await open( page );
		await page.getByRole( 'button', { name: 'All clients' } ).focus();
		await page.keyboard.press( 'Tab' );
		await expect( page.getByRole( 'tooltip', { name: 'At least two confirmed bookings' } ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( page.getByRole( 'tooltip' ) ).toHaveCount( 0 );
	} );
} );

test.describe( 'client profile', () => {
	test( 'copy email (clipboard) and the manual fallback; no phone row without a phone', async ( {
		page,
		context,
	} ) => {
		const tag = 'copy';
		seed( tag, 'nophone', 2 * DAY, { name: `${ runId } No Phone`, phone: '' } );
		await context.grantPermissions( [ 'clipboard-read', 'clipboard-write' ] );

		await open( page, `${ runId }-${ tag }` );
		const email = mail( tag, 'nophone' );
		const row = profile( page ).getByRole( 'button', { name: `Copy email, ${ email }` } );
		await expect( row ).toBeVisible();
		await expect( profile( page ).getByRole( 'button', { name: /^Copy phone number/ } ) ).toHaveCount( 0 );

		await row.click();
		await expect( page.getByRole( 'status' ).filter( { hasText: 'Email copied' } ).first() ).toBeVisible();
		await expect( row ).toHaveAttribute( 'data-copied', 'true' );
		expect( await page.evaluate( () => navigator.clipboard.readText() ) ).toBe( email );
		await expect( row ).not.toHaveAttribute( 'data-copied', 'true', { timeout: 4000 } );

		await page.evaluate( () => {
			Object.defineProperty( navigator, 'clipboard', {
				value: { writeText: () => Promise.reject( new Error( 'denied' ) ) },
			} );
		} );
		await row.click();
		const dialog = page.getByRole( 'dialog', { name: 'Copy email' } );
		await expect( dialog ).toBeVisible();
		const input = dialog.getByLabel( 'Select and copy' );
		await expect( input ).toBeFocused();
		await expect( input ).toHaveValue( email );
		expect( await input.evaluate( ( el: HTMLInputElement ) => el.selectionEnd - el.selectionStart ) ).toBe( email.length );
		expect( await axe( page ) ).toEqual( [] );
		await page.keyboard.press( 'Escape' );
		await expect( row ).toBeFocused();
	} );

	test( 'View all lists prices apart from payments; an appointment opens the booking dialog', async ( {
		page,
	} ) => {
		const tag = 'history';
		const who = 'jordan';
		seed( tag, who, 2 * DAY, { name: `${ runId } Jordan`, price: 12000, paid: 3000 } );
		seed( tag, who, -5 * DAY, { name: `${ runId } Jordan`, price: 12000, paid: 12000 } );
		seed( tag, who, -9 * DAY, { name: `${ runId } Jordan`, price: 0 } );
		seed( tag, who, -12 * DAY, { name: `${ runId } Jordan`, price: 15000, paid: 15000 } );

		await open( page, `${ runId }-${ tag }` );
		await expect( profile( page ).locator( '[data-visit]' ) ).toHaveCount( 3 );
		const viewAll = profile( page ).getByRole( 'button', { name: 'View all' } );
		await viewAll.focus();
		await page.keyboard.press( 'Enter' );
		const dialog = page.getByRole( 'dialog', { name: 'Booking history' } );
		await expect( dialog.locator( '[data-visit]' ) ).toHaveCount( 4 );
		await expect( dialog.locator( '.sb-cl-history-total' ) ).toContainText( '$300' );
		await expect( dialog.locator( '[data-visit]' ).first() ).toContainText( '$120' );
		await expect( dialog.locator( '[data-visit]' ).first() ).toContainText( '$30 paid' );
		const free = dialog.locator( '[data-visit]' ).filter( { hasText: 'Free' } );
		await expect( free ).not.toContainText( 'paid' );
		expect( await axe( page ) ).toEqual( [] );

		await page.keyboard.press( 'Escape' );
		await expect( viewAll ).toBeFocused();

		await viewAll.click();
		await dialog.locator( '[data-visit]' ).nth( 1 ).click();
		await expect( dialog ).toHaveCount( 0 );
		const booking = page.getByRole( 'dialog', { name: 'Booking details' } );
		await expect( booking ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( viewAll ).toBeFocused();

		await profile( page ).locator( '[data-visit]' ).first().click();
		await expect( booking ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( profile( page ).locator( '[data-visit]' ).first() ).toBeFocused();
	} );

	test( 'Book again prefills contact and last active service, never notes; creating selects the client', async ( {
		page,
	} ) => {
		const tag = 'rebook';
		const service = `E2E ${ runId } Strategy`;
		run( [
			'eval',
			`\\Techimium\\SoloBooking\\App\\Models\\BookingType::create( array( 'name' => ${ JSON.stringify( service ) }, 'price' => 12000, 'duration' => 60, 'active' => 1 ) );`,
		] );
		seed( tag, 'jordan', -5 * DAY, {
			name: `${ runId } Jordan`,
			phone: '+1 202 555 0100',
			service,
			notes: 'Prefers mornings',
		} );

		await open( page, `${ runId }-${ tag }` );
		await expect( profile( page ).locator( '[data-visit]' ) ).toHaveCount( 1 );
		await profile( page ).getByRole( 'button', { name: 'Book again' } ).click();
		const dialog = page.getByRole( 'dialog', { name: 'New booking' } );
		await expect( dialog.getByLabel( 'Client name' ) ).toHaveValue( `${ runId } Jordan` );
		await expect( dialog.getByLabel( 'Email', { exact: true } ) ).toHaveValue( mail( tag, 'jordan' ) );
		await expect( dialog.getByLabel( 'Phone' ) ).toHaveValue( '+1 202 555 0100' );
		await expect( dialog.getByLabel( 'Notes' ) ).toHaveValue( '' );
		await expect( dialog.getByLabel( 'Service' ).locator( 'option:checked' ) ).toHaveText( service );
		expect( await axe( page ) ).toEqual( [] );
		await page.keyboard.press( 'Escape' );

		// A hidden service falls back to the first active one; contact stays.
		run( [
			'eval',
			`global $wpdb; $wpdb->query( $wpdb->prepare( "UPDATE {$wpdb->prefix}sb_booking_types SET active = 0 WHERE name = %s", ${ JSON.stringify( service ) } ) );`,
		] );
		await page.reload();
		await search( page ).fill( `${ runId }-${ tag }` );
		await expect( profile( page ).locator( '[data-visit]' ) ).toHaveCount( 1 );
		await profile( page ).getByRole( 'button', { name: 'Book again' } ).click();
		await expect( dialog.getByLabel( 'Service' ).locator( 'option:checked' ) ).not.toHaveText( service );
		await expect( dialog.getByLabel( 'Client name' ) ).toHaveValue( `${ runId } Jordan` );
		await page.keyboard.press( 'Escape' );

		// A new client booked while filtered: filter and search clear, the client is selected.
		await page.getByRole( 'button', { name: 'Returning' } ).click();
		await search( page ).fill( 'nobody-at-all' );
		await expect( page.getByText( 'No matching clients' ) ).toBeVisible();
		await page.getByRole( 'button', { name: 'New booking', exact: true } ).first().click();
		await expect( dialog.getByLabel( 'Client name' ) ).toHaveValue( '' );
		await expect( dialog.getByLabel( 'Email', { exact: true } ) ).toHaveValue( '' );
		// A time chip, not "find next" (shown first late in the day when today has no times left).
		const times = dialog.getByRole( 'region', { name: 'Available times' } ).getByRole( 'button' );
		await expect( times.first() ).toBeVisible();
		const next = times.filter( { hasNotText: /\d:\d\d/ } );
		if ( await next.count() ) {
			await next.first().click();
		}
		await times.filter( { hasText: /\d:\d\d/ } ).first().click();
		await dialog.getByLabel( 'Client name' ).fill( `${ runId } Mia New` );
		await dialog.getByLabel( 'Email', { exact: true } ).fill( mail( tag, 'mia' ) );
		await dialog.getByLabel( 'Phone' ).fill( '5550199' );
		await dialog.getByRole( 'button', { name: 'Add booking' } ).click();
		await expect( dialog ).toHaveCount( 0 );
		await expect( page.getByRole( 'button', { name: 'All clients' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
		await expect( search( page ) ).toHaveValue( '' );
		await expect( profile( page ).getByRole( 'heading', { name: `${ runId } Mia New` } ) ).toBeVisible();
	} );

	test( 'profile load error retries only the profile', async ( { page } ) => {
		const tag = 'perror';
		seed( tag, 'ana', 2 * DAY, { name: `${ runId } Ana` } );
		let fail = true;
		await page.route( CLIENTS_PROFILE, route =>
			fail ? route.fulfill( { status: 500, contentType: 'application/json', body: '{"message":"Server error"}' } ) : route.fallback()
		);
		await open( page, `${ runId }-${ tag }` );
		await expect( profile( page ).getByText( "Couldn't load this client" ) ).toBeVisible( { timeout: 10000 } );
		await expect( profile( page ).getByRole( 'button', { name: 'Book again' } ) ).toHaveAttribute( 'aria-disabled', 'true' );
		fail = false;
		await profile( page ).getByRole( 'button', { name: 'Try again' } ).click();
		await expect( profile( page ).locator( '[data-visit]' ) ).toHaveCount( 1 );
		await expect( profile( page ).getByRole( 'button', { name: 'Book again' } ) ).toHaveAttribute( 'aria-disabled', 'false' );
	} );
} );

test.describe( 'client export', () => {
	test( 'downloads the full filtered match; disabled when nothing matches; failure toast', async ( { page } ) => {
		const tag = 'export';
		for ( let i = 1; i <= 9; i++ ) {
			seed( tag, `c${ i }`, -i * DAY, { name: `${ runId } X${ i }`, paid: i * 1000 } );
		}
		seed( tag, 'inject', -2 * DAY, { name: '=HYPERLINK("http://x")', phone: '+1 555 0100' } );

		await open( page, `${ runId }-${ tag }` );
		await expect( pager( page ) ).toContainText( 'of 10 clients' );
		await page.getByRole( 'button', { name: /^Sort by Total paid/ } ).click();

		const [ download ] = await Promise.all( [
			page.waitForEvent( 'download' ),
			page.getByRole( 'button', { name: 'Export CSV' } ).click(),
		] );
		expect( download.suggestedFilename() ).toMatch( /^solo-booking-clients-\d{4}-\d{2}-\d{2}\.csv$/ );
		const csv = ( await download.createReadStream() ) as NodeJS.ReadableStream;
		let text = '';
		for await ( const chunk of csv ) {
			text += chunk.toString();
		}
		expect( text.charCodeAt( 0 ) ).toBe( 0xfeff );
		const lines = text.slice( 1 ).trim().split( '\r\n' );
		expect( lines[ 0 ] ).toBe( '"Client","Email","Phone","Bookings","Last booking","Next booking","Total paid (USD)"' );
		expect( lines ).toHaveLength( 11 );
		expect( lines[ 1 ] ).toContain( mail( tag, 'c9' ) );
		expect( lines[ 1 ] ).toContain( '"90.00"' );
		expect( text ).toContain( '"\'=HYPERLINK(""http://x"")"' );
		expect( text ).toContain( '"\'+1 555 0100"' );
		await expect( page.getByRole( 'status' ).filter( { hasText: 'Exported 10 clients' } ).first() ).toBeVisible();

		await page.route( CLIENTS_EXPORT, route =>
			route.fulfill( { status: 500, contentType: 'application/json', body: '{"message":"Server error"}' } )
		);
		await page.getByRole( 'button', { name: 'Export CSV' } ).click();
		await expect( page.getByText( "Couldn't export clients", { exact: true } ) ).toBeVisible();
		await expect( page.getByText( 'Something went wrong' ) ).toHaveCount( 0 );
		await expect( page.getByRole( 'button', { name: 'Export CSV' } ) ).toBeEnabled();

		await search( page ).fill( 'nobody-at-all-here' );
		await expect( page.getByText( 'No matching clients' ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: 'Export CSV' } ) ).toBeDisabled();
	} );
} );

test.describe( 'clients states', () => {
	test( 'loading skeleton, then a retryable error', async ( { page } ) => {
		seed( 'states', 'ana', DAY, { name: `${ runId } States` } );
		let mode: 'stall' | 'fail' | 'pass' = 'stall';
		await page.route( CLIENTS_LIST, route => {
			if ( mode === 'stall' ) {
				return undefined;
			}
			if ( mode === 'fail' ) {
				return route.fulfill( { status: 500, contentType: 'application/json', body: '{"message":"Server error"}' } );
			}
			return route.fallback();
		} );
		await open( page );
		await expect( page.getByRole( 'status' ).filter( { hasText: 'Loading clients…' } ) ).toBeAttached();
		await expect( page.getByRole( 'group', { name: 'Sort clients' } ) ).toBeVisible();

		mode = 'fail';
		await page.reload();
		await expect( page.getByText( "Couldn't load clients" ) ).toBeVisible( { timeout: 10000 } );
		await expect( page.getByRole( 'group', { name: 'Filter clients' } ) ).toBeVisible();
		expect( await axe( page ) ).toEqual( [] );
		mode = 'pass';
		await page.getByRole( 'button', { name: 'Try again' } ).click();
		await expect( rows( page ).first() ).toBeVisible();
	} );

	test( 'no clients yet, and no matching clients with Clear filters', async ( { page } ) => {
		seed( 'clear', 'ana', DAY, { name: `${ runId } Clear` } );
		await page.route( CLIENTS_LIST, route =>
			route.fulfill( {
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify( {
					success: true,
					data: {
						results: [],
						total: 0,
						limit: 7,
						count: 0,
						current_page: 1,
						has_more: false,
						meta: { clients: 0, returning: 0, today: '2026-12-16' },
					},
				} ),
			} )
		);
		await open( page );
		await expect( page.getByText( 'Your first client starts here' ) ).toBeVisible();
		await expect( page.getByText( '0 clients · 0 returning' ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: 'Export CSV' } ) ).toHaveCount( 0 );
		expect( await axe( page ) ).toEqual( [] );
		await page.getByRole( 'button', { name: 'New booking' } ).click();
		await expect( page.getByRole( 'dialog', { name: 'New booking' } ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await page.unroute( CLIENTS_LIST );

		await page.reload();
		await expect( page.getByRole( 'heading', { level: 1, name: 'Clients' } ) ).toBeVisible();
		await page.getByRole( 'button', { name: /^Sort by Total paid/ } ).click();
		await page.getByRole( 'button', { name: 'Returning' } ).click();
		await search( page ).fill( 'nobody-at-all-here' );
		await expect( page.getByText( 'No matching clients' ) ).toBeVisible();
		await expect( page.getByText( 'Try another name, email address or phone number.' ) ).toBeVisible();
		await expect( page.getByRole( 'group', { name: 'Sort clients' } ) ).toHaveCount( 0 );
		await expect( profile( page ) ).toHaveCount( 0 );
		expect( await axe( page ) ).toEqual( [] );
		await page.getByRole( 'button', { name: 'Clear filters' } ).click();
		await expect( search( page ) ).toHaveValue( '' );
		await expect( page.getByRole( 'button', { name: 'All clients' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
		await expect( page.getByRole( 'button', { name: /^Sort by Total paid/ } ) ).toHaveAccessibleName(
			'Sort by Total paid, currently descending'
		);
	} );

	test( 'reduced motion stops the profile animations', async ( { page } ) => {
		seed( 'motion', 'ana', 2 * DAY, { name: `${ runId } Motion` } );
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await open( page, `${ runId }-motion` );
		await expect( profile( page ).locator( '[data-visit]' ) ).toHaveCount( 1 );
		for ( const selector of [ '.sb-cl-portrait > span', '.sb-cl-name', '.sb-cl-recent .sb-cl-visit' ] ) {
			expect( await page.locator( selector ).first().evaluate( el => getComputedStyle( el ).animationName ) ).toBe(
				'none'
			);
		}
	} );

	test( 'keyboard only: row, View all, Escape back to View all', async ( { page } ) => {
		const tag = 'keys';
		seed( tag, 'ana', 2 * DAY, { name: `${ runId } Keys Ana` } );
		seed( tag, 'bo', 3 * DAY, { name: `${ runId } Keys Bo` } );
		await open( page, `${ runId }-${ tag }` );
		await expect( rows( page ) ).toHaveCount( 2 );

		await rows( page ).nth( 1 ).focus();
		await page.keyboard.press( 'Enter' );
		await expect( rows( page ).nth( 1 ) ).toHaveAttribute( 'aria-pressed', 'true' );
		await expect( profile( page ).locator( '.sb-cl-name' ) ).toContainText( 'Keys Bo' );

		const viewAll = profile( page ).getByRole( 'button', { name: 'View all' } );
		for ( let i = 0; i < 12 && ! ( await viewAll.evaluate( el => el === document.activeElement ) ); i++ ) {
			await page.keyboard.press( 'Tab' );
		}
		await expect( viewAll ).toBeFocused();
		await page.keyboard.press( 'Enter' );
		await expect( page.getByRole( 'dialog', { name: 'Booking history' } ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( page.getByRole( 'dialog', { name: 'Booking history' } ) ).toHaveCount( 0 );
		await expect( viewAll ).toBeFocused();
	} );
} );

const layout = async ( page: Page ) => {
	const tag = 'layout';
	seed( tag, 'ana', 2 * DAY, { name: `${ runId } Ana Layout`, phone: '5550142' } );
	seed( tag, 'ana', -3 * DAY, { name: `${ runId } Ana Layout`, phone: '5550142' } );
	seed( tag, 'bo', 3 * DAY, { name: `${ runId } Bo Layout`, phone: '5550143' } );
	await open( page, `${ runId }-${ tag }` );
	await expect( rows( page ) ).toHaveCount( 2 );
};

const visibleSorts = ( page: Page ) =>
	page
		.getByRole( 'group', { name: 'Sort clients' } )
		.getByRole( 'button' )
		.evaluateAll( buttons =>
			buttons.filter( b => getComputedStyle( b ).display !== 'none' ).map( b => b.textContent?.replace( /[↑↓]/, '' ) )
		);

test.describe( 'clients responsive', () => {
	test( '1366: all columns and the profile beside', async ( { page } ) => {
		await page.setViewportSize( { width: 1366, height: 768 } );
		await layout( page );
		expect( await visibleSorts( page ) ).toEqual( [ 'Client', 'Bookings', 'Last booking', 'Next booking', 'Total paid' ] );
		const list = await page.getByRole( 'region', { name: 'Client directory' } ).boundingBox();
		const side = await profile( page ).boundingBox();
		expect( side!.x ).toBeGreaterThan( list!.x + list!.width - 1 );
	} );

	test( '1024: no Last booking, phone under the name', async ( { page } ) => {
		await page.setViewportSize( { width: 1024, height: 768 } );
		await layout( page );
		expect( await visibleSorts( page ) ).toEqual( [ 'Client', 'Bookings', 'Next booking', 'Total paid' ] );
		await expect( rows( page ).first().locator( '.sb-cl-phone' ) ).toBeVisible();
		await expect( rows( page ).first().locator( '.sb-cl-email' ) ).toBeHidden();
	} );

	test( '820: profile below and scrolled into view on select', async ( { page } ) => {
		await page.setViewportSize( { width: 820, height: 600 } );
		await layout( page );
		const list = await page.getByRole( 'region', { name: 'Client directory' } ).boundingBox();
		const side = await profile( page ).boundingBox();
		expect( side!.y ).toBeGreaterThan( list!.y + list!.height - 1 );
		await rows( page ).nth( 1 ).click();
		await expect( profile( page ) ).toBeInViewport();
	} );

	for ( const width of [ 390, 375 ] ) {
		test( `${ width }: narrow columns, no overflow, 40px controls, history fits`, async ( { page } ) => {
			await page.setViewportSize( { width, height: 844 } );
			await layout( page );
			expect( await visibleSorts( page ) ).toEqual(
				width === 375 ? [ 'Client', 'Next booking' ] : [ 'Client', 'Next booking', 'Total paid' ]
			);
			await expectNoHorizontalOverflow( page );
			const sortBox = await page.getByRole( 'button', { name: /^Sort by Client/ } ).boundingBox();
			expect( sortBox!.height ).toBeGreaterThanOrEqual( 40 );
			await rows( page ).filter( { hasText: 'Ana Layout' } ).click();
			await profile( page ).getByRole( 'button', { name: 'View all' } ).click();
			const box = await page.getByRole( 'dialog', { name: 'Booking history' } ).boundingBox();
			expect( box!.x ).toBeGreaterThanOrEqual( 0 );
			expect( box!.x + box!.width ).toBeLessThanOrEqual( width );
		} );
	}
} );
