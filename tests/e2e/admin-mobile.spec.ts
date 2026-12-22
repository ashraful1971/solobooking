import type { Locator, Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import { dayAhead } from './support/dates';
import { uniqueEmail } from './support/run-id';
import { seedBooking } from './support/wp';

const ADMIN_URL = '/wp-admin/admin.php?page=solo-booking#';
const MIN_TOUCH_TARGET = 40;

test.use( { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } );

async function expectNoHorizontalOverflow( page: Page ): Promise< void > {
	const { documentWidth, rootWidth, viewportWidth } = await page.evaluate( () => ( {
		documentWidth: document.documentElement.scrollWidth,
		rootWidth: document.getElementById( 'solo-booking' )?.scrollWidth ?? 0,
		viewportWidth: window.innerWidth,
	} ) );
	expect( documentWidth ).toBeLessThanOrEqual( viewportWidth + 1 );
	expect( rootWidth ).toBeGreaterThan( 0 );
	expect( rootWidth ).toBeLessThanOrEqual( viewportWidth + 1 );
}

async function expectTappable( control: Locator ): Promise< void > {
	await control.evaluate( el => el.scrollIntoView( { block: 'center' } ) );
	await expect( control ).toBeInViewport( { ratio: 1 } );
	const box = await control.boundingBox();
	expect( box?.width ).toBeGreaterThanOrEqual( MIN_TOUCH_TARGET );
	expect( box?.height ).toBeGreaterThanOrEqual( MIN_TOUCH_TARGET - 1 );
}

async function openScreen( page: Page, route: string, heading: string | RegExp ): Promise< void > {
	await page.goto( ADMIN_URL + route );
	await expect(
		page.getByRole( 'heading', typeof heading === 'string' ? { name: heading, exact: true } : { name: heading } )
	).toBeVisible();
}

test.describe( 'admin on a 390px phone', () => {
	test.beforeEach( () => {
		seedBooking( uniqueEmail( 'mobile-a' ), dayAhead( 5 ).iso, '09:00' );
		seedBooking( uniqueEmail( 'mobile-b' ), dayAhead( 6 ).iso, '10:00', true );
	} );

	test( 'dashboard fits', async ( { page } ) => {
		await openScreen( page, '/dashboard', /^Good (morning|afternoon|evening)/ );
		await expect( page.getByText( /Up next|In progress/ ).first() ).toBeVisible();
		await expectNoHorizontalOverflow( page );
	} );

	test( 'bookings agenda rows fit and open a dialog within the viewport', async ( { page } ) => {
		await openScreen( page, '/bookings', 'Bookings' );
		const row = page.locator( '[data-booking]' ).first();
		await expect( row.getByText( 'Confirmed', { exact: true } ) ).toBeInViewport( { ratio: 1 } );
		await expectNoHorizontalOverflow( page );
		await expectTappable( row );
		await expectTappable( page.getByRole( 'button', { name: 'Filter bookings' } ) );

		await row.click();
		const dialog = page.getByRole( 'dialog', { name: 'Booking details' } );
		await expect( dialog ).toBeVisible();
		expect( ( await dialog.boundingBox() )?.width ).toBeLessThanOrEqual( 390 * 0.94 + 1 );
		await expectNoHorizontalOverflow( page );
	} );

	test( 'new booking dialog fits', async ( { page } ) => {
		await openScreen( page, '/bookings', 'Bookings' );
		await page.getByRole( 'button', { name: 'New booking', exact: true } ).first().click();
		const dialog = page.getByRole( 'dialog', { name: 'New booking' } );
		await expect( dialog ).toBeVisible();
		expect( ( await dialog.boundingBox() )?.width ).toBeLessThanOrEqual( 390 * 0.94 + 1 );
		await expectNoHorizontalOverflow( page );
	} );

	test( 'reduced motion stops the rail and date heading animations', async ( { page } ) => {
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await openScreen( page, '/bookings', 'Bookings' );
		await expect( page.locator( '.sb-bk-block' ).first() ).toBeAttached();
		const names = await page.evaluate( () =>
			[ ...document.querySelectorAll( '.sb-bk-block, .sb-bk-date' ) ].map( el => getComputedStyle( el ).animationName )
		);
		expect( names.every( name => name === 'none' ) ).toBe( true );
	} );

	test( 'services list and modal fit', async ( { page } ) => {
		await openScreen( page, '/booking_types', 'Services' );
		await expectNoHorizontalOverflow( page );
		await page.getByRole( 'button', { name: 'New service' } ).click();
		const modal = page.getByRole( 'dialog', { name: 'New service' } );
		await expect( modal ).toBeVisible();
		await expect( modal.getByRole( 'button', { name: 'Create service' } ) ).toBeInViewport();
		await expectNoHorizontalOverflow( page );
	} );

	test( 'payments list shows amount and status', async ( { page } ) => {
		await openScreen( page, '/payments', 'Payments' );
		await expectNoHorizontalOverflow( page );
		const row = page.locator( '.sb-pay-row' ).first();
		await expect( row.locator( '.sb-pay-money' ) ).toBeInViewport( { ratio: 1 } );
		await expect( row.getByText( /^(Paid|Pending)$/ ) ).toBeInViewport( { ratio: 1 } );
	} );

	for ( const tab of [ 'Profile', 'Availability', 'Payments', 'Notifications', 'Booking Form' ] ) {
		test( `settings ${ tab } panel fits and can be saved`, async ( { page } ) => {
			await openScreen( page, '/settings', 'Settings' );
			await page.getByRole( 'button', { name: tab, exact: true } ).click();
			await expectNoHorizontalOverflow( page );
			await expectTappable( page.getByRole( 'button', { name: 'Save Changes' } ) );
		} );
	}

	for ( const subTab of [ 'Weekly Schedule', 'Time Off', 'Buffer & Notice' ] ) {
		test( `availability ${ subTab } fits`, async ( { page } ) => {
			await openScreen( page, '/settings', 'Settings' );
			await page.getByRole( 'button', { name: 'Availability', exact: true } ).click();
			await page.getByRole( 'button', { name: subTab } ).click();
			await expectNoHorizontalOverflow( page );
			await expectTappable( page.getByRole( 'button', { name: 'Save Changes' } ) );
		} );
	}
} );
