import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import { runId, uniqueEmail, uniqueName } from './support/run-id';
import { findBooking, seedBookingAt, updatePayment } from './support/wp';

const PAYMENTS_URL = '/wp-admin/admin.php?page=solo-booking#/payments';
const LIST_REQUEST = /solo-booking(\/|%2F)v1(\/|%2F)payments(\?|&|$)/;
const DAY = 60 * 24;

async function open( page: Page, query = '' ): Promise< void > {
	await page.goto( `${ PAYMENTS_URL }${ query }` );
	await expect( page.getByRole( 'heading', { level: 1, name: 'Payments' } ) ).toBeVisible();
}

async function search( page: Page, text: string ): Promise< void > {
	await page.getByLabel( 'Search by client, service, method or reference' ).fill( text );
}

const rows = ( page: Page ) => page.getByRole( 'list', { name: 'Payments' } ).locator( '[data-payment]' );
const tabs = ( page: Page ) => page.getByRole( 'group', { name: 'Payment status' } );

async function axe( page: Page ): Promise< string[] > {
	const result = await new AxeBuilder( { page } )
		.include( '#solo-booking' )
		.include( '#solo-booking-portal' )
		.analyze();
	return result.violations.map( v => `${ v.id }: ${ v.nodes.map( n => n.target.join( ' ' ) ).join( ', ' ) }` );
}

async function expectNoHorizontalOverflow( page: Page ): Promise< void > {
	const { documentWidth, viewportWidth } = await page.evaluate( () => ( {
		documentWidth: document.documentElement.scrollWidth,
		viewportWidth: window.innerWidth,
	} ) );
	expect( documentWidth ).toBeLessThanOrEqual( viewportWidth + 1 );
}

/** Four payments of this run: a paid card deposit, a pending cash deposit, a refunded and a failed card payment. */
function seedPayments(): Record< 'paid' | 'cash' | 'refunded' | 'failed', string > {
	const people = {
		paid: uniqueEmail( 'pay-paid' ),
		cash: uniqueEmail( 'pay-cash' ),
		refunded: uniqueEmail( 'pay-refunded' ),
		failed: uniqueEmail( 'pay-failed' ),
	};
	seedBookingAt( people.paid, 3 * DAY, { payment: 'paid', name: uniqueName( 'Paid Client' ) } );
	seedBookingAt( people.cash, 4 * DAY, { payment: 'cash', name: uniqueName( 'Cash Client' ) } );
	seedBookingAt( people.refunded, 5 * DAY, { payment: 'paid', name: uniqueName( 'Refunded Client' ) } );
	seedBookingAt( people.failed, 6 * DAY, { payment: 'paid', status: 'pending', name: uniqueName( 'Failed Client' ) } );
	updatePayment( people.paid, { transaction_id: `pi_${ runId }_paid` } );
	updatePayment( people.refunded, { status: 'refunded', refunded_amount: 1000 } );
	updatePayment( people.failed, { status: 'rejected', paid_at: null } );
	return people;
}

test.describe( 'payments', () => {
	test( 'header, tabs, search and sort run on the server', async ( { page } ) => {
		seedPayments();
		await open( page );

		await expect( page.getByRole( 'button', { name: 'Last 30 days' } ) ).toBeVisible();
		await expect( page.locator( '[data-page-header] p' ) ).toHaveText( / · \d+ payments?$/ );

		await search( page, runId );
		await expect( rows( page ) ).toHaveCount( 4 );
		await expect( page.getByText( '4 payments', { exact: true } ) ).toBeVisible();

		await tabs( page ).getByRole( 'button', { name: 'Paid' } ).click();
		await expect( rows( page ) ).toHaveCount( 1 );
		await expect( rows( page ).first() ).toContainText( 'Paid Client' );
		await expect( rows( page ).first() ).toContainText( 'Deposit' );

		await tabs( page ).getByRole( 'button', { name: /^Pending/ } ).click();
		await expect( rows( page ) ).toHaveCount( 1 );
		await expect( rows( page ).first() ).toContainText( 'Cash Client' );

		await tabs( page ).getByRole( 'button', { name: 'Refunded' } ).click();
		await expect( rows( page ) ).toHaveCount( 1 );
		await expect( rows( page ).first() ).toContainText( 'Refunded' );

		await tabs( page ).getByRole( 'button', { name: 'Failed' } ).click();
		await expect( rows( page ) ).toHaveCount( 1 );
		await expect( rows( page ).first() ).toContainText( 'Failed' );

		await tabs( page ).getByRole( 'button', { name: 'All' } ).click();
		await expect( rows( page ) ).toHaveCount( 4 );

		const sorts = page.getByRole( 'group', { name: 'Sort payments' } );
		await sorts.getByRole( 'button', { name: /^Sort by Client/ } ).click();
		await expect( rows( page ).first() ).toContainText( 'Cash Client' );
		await sorts.getByRole( 'button', { name: /^Sort by Client/ } ).click();
		await expect( rows( page ).first() ).toContainText( 'Refunded Client' );

		await search( page, `${ runId }-nobody-matches` );
		await expect( page.getByText( 'No matching payments' ) ).toBeVisible();
		await page.getByRole( 'button', { name: 'Clear filters' } ).click();
		await expect( page.getByLabel( 'Search by client, service, method or reference' ) ).toHaveValue( '' );

		await search( page, runId );
		await expect( rows( page ) ).toHaveCount( 4 );
		expect( await axe( page ) ).toEqual( [] );
	} );

	test( 'method rows and chart bars filter the list with removable chips', async ( { page } ) => {
		seedPayments();
		await open( page );
		await search( page, runId );
		await expect( rows( page ) ).toHaveCount( 4 );

		const methods = page.getByRole( 'group', { name: 'Filter received payments by method' } );
		const card = methods.getByRole( 'button', { name: /^Card \$/ } );
		await card.click();
		await expect( card ).toHaveAttribute( 'aria-pressed', 'true' );
		await expect( tabs( page ).getByRole( 'button', { name: 'Paid' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
		const chip = page.getByRole( 'button', { name: 'Remove Card filter' } );
		await expect( chip ).toBeVisible();
		// The method row resets the search, as in V8.
		await expect( page.getByLabel( 'Search by client, service, method or reference' ) ).toHaveValue( '' );
		await expect( rows( page ).filter( { hasText: 'Cash' } ) ).toHaveCount( 0 );
		expect( await axe( page ) ).toEqual( [] );
		await chip.click();
		await expect( chip ).toHaveCount( 0 );
		await expect( tabs( page ).getByRole( 'button', { name: 'All' } ) ).toHaveAttribute( 'aria-pressed', 'true' );

		const chart = page.getByRole( 'group', { name: 'Filter by payment date' } );
		const today = chart.getByRole( 'button' ).last();
		await today.click();
		await expect( today ).toHaveAttribute( 'aria-pressed', 'true' );
		const dateChip = page.locator( '[data-chip="bucket"]' );
		await expect( dateChip ).toBeVisible();
		await search( page, runId );
		// Paid today: the card deposit only (refunded and failed are other tabs).
		await expect( rows( page ) ).toHaveCount( 1 );
		await dateChip.click();
		await expect( dateChip ).toHaveCount( 0 );
		await expect( rows( page ) ).toHaveCount( 4 );
	} );

	test( 'custom dates are validated and the menu returns focus', async ( { page } ) => {
		await open( page );
		const trigger = page.getByRole( 'button', { name: 'Last 30 days' } );
		await trigger.click();
		await expect( page.getByRole( 'menuitem', { name: 'Last 30 days' } ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( trigger ).toBeFocused();

		await trigger.click();
		await page.getByRole( 'menuitem', { name: 'Custom dates' } ).click();
		const dialog = page.getByRole( 'dialog', { name: 'Custom dates' } );
		await expect( dialog ).toBeVisible();
		await dialog.getByLabel( 'From' ).fill( '2026-03-10' );
		await dialog.getByLabel( 'Through' ).fill( '2026-03-01' );
		await dialog.getByRole( 'button', { name: 'Apply dates' } ).click();
		await expect( dialog.locator( '[aria-invalid="true"]' ) ).toHaveCount( 1 );
		expect( await axe( page ) ).toEqual( [] );

		await dialog.getByLabel( 'Through' ).fill( '2026-03-31' );
		await dialog.getByRole( 'button', { name: 'Apply dates' } ).click();
		await expect( dialog ).toBeHidden();
		const custom = page.getByRole( 'button', { name: 'Custom dates' } );
		await expect( custom ).toBeFocused();
		await expect( page.locator( '[data-page-header] p' ) ).toContainText( 'Mar 1' );
	} );

	test( 'the dashboard link opens the requested period', async ( { page } ) => {
		await open( page, '?range=last_7_days' );
		await expect( page.getByRole( 'button', { name: 'Last 7 days' } ) ).toBeVisible();
	} );

	test( 'a pending cash payment is recorded from its dialog', async ( { page } ) => {
		const people = seedPayments();
		await open( page );
		await search( page, runId );
		const cashRow = rows( page ).filter( { hasText: 'Cash Client' } );
		await cashRow.click();

		const dialog = page.getByRole( 'dialog', { name: 'Payment details' } );
		await expect( dialog ).toBeVisible();
		await expect( dialog ).toContainText( 'Pending' );
		await expect( dialog ).toContainText( 'Deposit' );
		await expect( dialog ).toContainText( `P-${ findBooking( people.cash )?.payment_id }` );
		expect( await axe( page ) ).toEqual( [] );

		await dialog.getByRole( 'button', { name: 'Mark as paid' } ).click();
		const confirm = page.getByRole( 'dialog', { name: 'Record cash payment?' } );
		await expect( confirm ).toContainText( 'Record $10 received in cash?' );
		await confirm.getByRole( 'button', { name: 'Back' } ).click();
		await expect( dialog.getByRole( 'button', { name: 'Mark as paid' } ) ).toBeFocused();

		await dialog.getByRole( 'button', { name: 'Mark as paid' } ).click();
		await confirm.getByRole( 'button', { name: 'Mark as paid' } ).click();
		await expect( page.getByText( 'Cash payment recorded' ).first() ).toBeVisible();
		await expect( confirm ).toBeHidden();
		await expect( cashRow ).toContainText( 'Paid' );
		await expect( cashRow ).toBeFocused();
	} );

	test( 'a payment settled meanwhile shows the server refusal inside the dialog', async ( { page } ) => {
		const people = seedPayments();
		await open( page );
		await search( page, runId );
		await rows( page ).filter( { hasText: 'Cash Client' } ).click();
		const dialog = page.getByRole( 'dialog', { name: 'Payment details' } );
		await dialog.getByRole( 'button', { name: 'Mark as paid' } ).click();

		updatePayment( people.cash, { status: 'completed', paid_at: '2026-01-01 10:00:00' } );
		const confirm = page.getByRole( 'dialog', { name: 'Record cash payment?' } );
		await confirm.getByRole( 'button', { name: 'Mark as paid' } ).click();
		await expect( confirm.getByRole( 'alert' ) ).toBeVisible();
		await expect( confirm.getByRole( 'button', { name: 'Back' } ) ).toBeEnabled();
		await expect( page.getByRole( 'region', { name: /Notifications/ } ).getByRole( 'listitem' ) ).toHaveCount( 0 );
		expect( await axe( page ) ).toEqual( [] );
	} );

	test( 'View booking hands over to the booking dialog; the reference copies', async ( { page, context } ) => {
		seedPayments();
		await context.grantPermissions( [ 'clipboard-read', 'clipboard-write' ] );
		await open( page );
		await search( page, runId );
		const row = rows( page ).filter( { hasText: 'Paid Client' } );
		await row.click();
		const dialog = page.getByRole( 'dialog', { name: 'Payment details' } );
		const copy = dialog.locator( '[data-copy-reference]' );
		await expect( copy ).toHaveAccessibleName( `Copy pi_${ runId }_paid` );
		await copy.click();
		await expect( copy ).toContainText( 'Copied' );
		expect( await page.evaluate( () => navigator.clipboard.readText() ) ).toBe( `pi_${ runId }_paid` );

		await dialog.getByRole( 'button', { name: 'View booking' } ).click();
		await expect( dialog ).toBeHidden();
		const booking = page.getByRole( 'dialog' ).filter( { hasText: 'Paid Client' } );
		await expect( booking ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( booking ).toBeHidden();
		await expect( row ).toBeFocused();
	} );

	test( 'export downloads the filtered rows', async ( { page } ) => {
		seedPayments();
		await open( page );
		await search( page, runId );
		await expect( rows( page ) ).toHaveCount( 4 );
		const [ download ] = await Promise.all( [
			page.waitForEvent( 'download' ),
			page.getByRole( 'button', { name: 'Export CSV' } ).click(),
		] );
		expect( download.suggestedFilename() ).toMatch( /^solo-booking-payments-\d{4}-\d{2}-\d{2}\.csv$/ );
		const csv = readFileSync( ( await download.path() ) as string, 'utf8' ).trim().split( /\r?\n/ );
		expect( csv ).toHaveLength( 5 );
		expect( csv[ 0 ] ).toContain( 'Reference' );
		await expect( page.getByText( 'Exported 4 payments' ).first() ).toBeVisible();
	} );

	test( 'a failed list load can be retried', async ( { page } ) => {
		seedPayments();
		let fail = true;
		await page.route( LIST_REQUEST, route =>
			fail
				? route.fulfill( { status: 500, contentType: 'application/json', body: '{"message":"Server error"}' } )
				: route.continue()
		);
		await open( page );
		await expect( page.getByText( "We couldn't load payments" ) ).toBeVisible();
		expect( await axe( page ) ).toEqual( [] );
		fail = false;
		await page.getByRole( 'button', { name: 'Try again' } ).click();
		await expect( page.getByText( "We couldn't load payments" ) ).toBeHidden();
	} );

	test( 'a period with no payments offers all dates', async ( { page } ) => {
		seedPayments();
		await open( page, '?range=custom&from=2020-01-01&to=2020-01-31' );
		await expect( page.getByText( 'No payments in this period' ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: 'Export CSV' } ) ).toBeDisabled();
		expect( await axe( page ) ).toEqual( [] );
		await page.getByRole( 'button', { name: 'Show all dates' } ).click();
		await expect( page.getByRole( 'button', { name: 'All time' } ) ).toBeVisible();
	} );

	test( 'reduced motion draws the bars at their final height', async ( { page } ) => {
		seedPayments();
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await open( page );
		const bar = page.locator( '.sb-pay-bar i' ).last();
		await expect( bar ).toBeVisible();
		const animation = await bar.evaluate( el => getComputedStyle( el ).animationName );
		expect( animation ).toBe( 'none' );
	} );
} );

test.describe( 'payments at 820px', () => {
	test.use( { viewport: { width: 820, height: 1000 } } );

	test( 'the list and side panels stack in one column', async ( { page } ) => {
		seedPayments();
		await open( page );
		const list = page.locator( '#sb-payments-list' );
		const received = page.getByRole( 'complementary', { name: 'Payments received' } );
		await expect( received ).toBeVisible();
		const [ a, b ] = [ await list.boundingBox(), await received.boundingBox() ];
		expect( b!.y ).toBeGreaterThan( a!.y + a!.height - 1 );
		await expectNoHorizontalOverflow( page );
	} );
} );

test.describe( 'payments on a 390px phone', () => {
	test.use( { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } );

	test( 'rows show client, status and amount without horizontal scroll', async ( { page } ) => {
		seedPayments();
		await open( page );
		await search( page, runId );
		await expect( rows( page ) ).toHaveCount( 4 );
		await expectNoHorizontalOverflow( page );
		const row = rows( page ).filter( { hasText: 'Paid Client' } );
		await expect( row.locator( '.sb-pay-money' ) ).toBeInViewport( { ratio: 1 } );
		await expect( row.getByText( 'Paid', { exact: true } ) ).toBeInViewport( { ratio: 1 } );
		await expect( row.locator( '.sb-pay-date' ) ).toBeHidden();
		expect( await axe( page ) ).toEqual( [] );
	} );
} );
