import { test, expect, type Page } from '@playwright/test';
import { newCustomerPage } from '../e2e/support/fixtures';
import { dayAhead } from '../e2e/support/dates';
import { fillDetails, openBookingForm, pickDay, pickDayAndFirstSlot, pickService } from '../e2e/support/booking-form';
import { seedMenu } from '../e2e/support/visitor';
import { EMAIL_PREFIX, uniqueEmail } from '../e2e/support/run-id';
import { deleteServices, purgeBookings, seedBooking, setDesign } from '../e2e/support/wp';

// Screenshot baselines (chromium-linux). Update deliberately with --update-snapshots
// when a change is meant to alter what they cover.

const viewports = [
	{ name: '1366', width: 1366, height: 768 },
	{ name: '390', width: 390, height: 844 },
];

// Dates, times and month names depend on the server's real date: masked.
const dated = ( page: Page ) => {
	const form = page.locator( '#solo-booking' );
	return [ form.locator( '.days' ), form.locator( '.hours' ), form.locator( '.nav' ), form.getByText( /\d{4}|\d:\d\d|day,/ ) ];
};

test.describe( 'visitor form', () => {
	test.afterEach( () => {
		setDesign( '' );
		deleteServices( EMAIL_PREFIX );
	} );

	for ( const viewport of viewports ) {
		test( `is unchanged at ${ viewport.name }`, async ( { browser } ) => {
			const page = await newCustomerPage( browser, { viewport, deviceScaleFactor: 1 } );
			await openBookingForm( page );
			// A full future day, so the number of offered times does not depend on the time of day.
			await pickDay( page, dayAhead( 2 ) );
			await page.mouse.move( 0, 0 );
			await page.evaluate( () => document.fonts.ready );
			await expect( page.locator( '#solo-booking' ) ).toHaveScreenshot( `visitor-form-${ viewport.name }.png`, {
				mask: dated( page ),
			} );
			await page.context().close();
		} );

		test( `details step is unchanged at ${ viewport.name }`, async ( { browser } ) => {
			const page = await newCustomerPage( browser, { viewport, deviceScaleFactor: 1 } );
			await openBookingForm( page );
			await pickService( page );
			await pickDayAndFirstSlot( page, dayAhead( 2 ) );
			await fillDetails( page, { name: 'Visual Check', phone: '5550199', email: 'visual@example.com' } );
			await page.mouse.move( 0, 0 );
			await page.evaluate( () => document.fonts.ready );
			await expect( page.locator( '#solo-booking' ) ).toHaveScreenshot( `visitor-details-${ viewport.name }.png`, {
				mask: dated( page ),
			} );
			await page.context().close();
		} );

		test( `manage page is unchanged at ${ viewport.name }`, async ( { browser } ) => {
			const email = uniqueEmail( `visual-manage-${ viewport.name }` );
			const booking = seedBooking( email, dayAhead( 9 ).iso, '11:00' );
			const page = await newCustomerPage( browser, { viewport, deviceScaleFactor: 1 } );
			try {
				await page.goto( booking.manage_url );
				await expect( page.getByRole( 'heading', { name: 'Your appointment' } ) ).toBeVisible();
				await page.evaluate( () => document.fonts.ready );
				await expect( page.locator( '#solo-booking' ) ).toHaveScreenshot( `visitor-manage-${ viewport.name }.png`, {
					mask: dated( page ),
				} );
			} finally {
				await page.context().close();
				purgeBookings( email );
			}
		} );

		for ( const design of [ 'coast', 'bloom', 'tempo' ] as const ) {
			test( `${ design } service menu is unchanged at ${ viewport.name }`, async ( { browser } ) => {
				setDesign( design );
				// Fixed names (not the run id) so line wrapping, and so the screenshot, is stable.
				seedMenu( label => `${ EMAIL_PREFIX }visual ${ label }` );
				const page = await newCustomerPage( browser, { viewport, deviceScaleFactor: 1 } );
				await openBookingForm( page );
				if ( design === 'tempo' ) {
					await page.locator( '#solo-booking' ).getByRole( 'button', { name: /^Change/ } ).click();
				}
				await expect( page.locator( '#solo-booking button.service' ) ).toHaveCount( 4 );
				await page.mouse.move( 0, 0 );
				await page.evaluate( () => document.fonts.ready );
				await expect( page.locator( '#solo-booking' ) ).toHaveScreenshot( `visitor-${ design }-services-${ viewport.name }.png`, {
					animations: 'disabled',
				} );
				await page.context().close();
			} );
		}
	}
} );

// Shared chrome from the design system, on the e2e fixture data (a static PageMark screen,
// so nothing depends on today's date).
test.describe( 'design-system chrome', () => {
	test.use( { viewport: { width: 1366, height: 768 } } );

	const openClients = async ( page: import( '@playwright/test' ).Page ) => {
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await page.goto( '/wp-admin/admin.php?page=solo-booking#/clients' );
		await expect( page.getByRole( 'heading', { level: 1, name: 'Clients' } ) ).toBeVisible();
		await page.evaluate( () => document.fonts.ready );
	};

	test( 'page header', async ( { page } ) => {
		await openClients( page );
		await expect( page.locator( '.sb-workspace [data-page-header]' ) ).toHaveScreenshot( 'chrome-header.png' );
	} );

	test( 'layout preferences menu', async ( { page } ) => {
		await openClients( page );
		await page.getByRole( 'button', { name: 'Page layout' } ).click();
		await expect( page.getByRole( 'dialog', { name: 'Page layout' } ) ).toHaveScreenshot( 'chrome-preferences.png' );
	} );

	test( 'confirm dialog', async ( { page } ) => {
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await page.goto( '/wp-admin/admin.php?page=solo-booking#/booking_types' );
		await page.getByRole( 'button', { name: /More actions for/ } ).first().click();
		await page.getByRole( 'menuitem', { name: 'Delete service' } ).click();
		await expect( page.getByRole( 'alertdialog' ) ).toHaveScreenshot( 'chrome-confirm-dialog.png' );
	} );

	test( 'error toast', async ( { page } ) => {
		await page.route( '**/solo-booking/v1/preferences**', route => route.fulfill( { status: 500, body: '{}' } ) );
		await openClients( page );
		await page.getByRole( 'button', { name: 'Page layout' } ).click();
		await page.getByRole( 'switch', { name: 'Coastal background' } ).click();
		const toast = page.locator( '#solo-booking [role="status"]' ).filter( { hasText: "Couldn't save layout preference" } );
		await expect( toast ).toHaveScreenshot( 'chrome-toast-error.png' );
	} );

	test( 'focused primary button', async ( { page } ) => {
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await page.goto( '/wp-admin/admin.php?page=solo-booking#/settings' );
		await page.getByLabel( 'Business name' ).fill( 'Bennett Studio' );
		const save = page.getByRole( 'button', { name: 'Save changes' } );
		await page.keyboard.press( 'Shift' );
		await save.focus();
		const box = await save.boundingBox();
		if ( ! box ) {
			throw new Error( 'Save button has no box' );
		}
		await expect( page ).toHaveScreenshot( 'chrome-focused-button.png', {
			clip: { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 },
		} );
	} );
} );
