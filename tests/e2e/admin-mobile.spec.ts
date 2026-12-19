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

	test( 'bookings list shows status, amount and a tappable edit action', async ( { page } ) => {
		await openScreen( page, '/bookings', 'Bookings' );
		await expect( page.getByText( 'Confirmed', { exact: true } ).first() ).toBeVisible();
		await expectNoHorizontalOverflow( page );

		const row = page.locator( '.sb-table-row' ).first();
		await expect( row.getByText( 'Confirmed', { exact: true } ) ).toBeInViewport( { ratio: 1 } );
		await expect( row.getByText( '$' ) ).toBeInViewport( { ratio: 1 } );
		const edit = row.getByRole( 'button', { name: 'View booking' } );
		await expectTappable( edit );

		await edit.click();
		const drawer = page.getByRole( 'dialog', { name: 'Booking Details' } );
		await expect( drawer ).toBeVisible();
		const drawerBox = await drawer.boundingBox();
		expect( drawerBox?.width ).toBeGreaterThanOrEqual( 389 );
		await expectNoHorizontalOverflow( page );
	} );

	test( 'new booking drawer is a full-width sheet', async ( { page } ) => {
		await openScreen( page, '/bookings', 'Bookings' );
		await page.getByRole( 'button', { name: 'New Booking' } ).click();
		const drawer = page.getByRole( 'dialog', { name: 'New Booking' } );
		await expect( drawer ).toBeVisible();
		expect( ( await drawer.boundingBox() )?.width ).toBeGreaterThanOrEqual( 389 );
		await expectNoHorizontalOverflow( page );
	} );

	test( 'services list and modal fit', async ( { page } ) => {
		await openScreen( page, '/booking_types', 'Services' );
		await expectNoHorizontalOverflow( page );
		await page.getByRole( 'button', { name: 'New Service' } ).click();
		const modal = page.getByRole( 'dialog', { name: 'New Service' } );
		await expect( modal ).toBeVisible();
		await expect( modal.getByRole( 'button', { name: 'Create Service' } ) ).toBeInViewport();
		await expectNoHorizontalOverflow( page );
	} );

	test( 'payments list shows amount and status', async ( { page } ) => {
		await openScreen( page, '/payments', 'Payments' );
		await expectNoHorizontalOverflow( page );
		const row = page.locator( '.sb-table-row' ).first();
		await expect( row.getByText( '$' ) ).toBeInViewport( { ratio: 1 } );
		await expect( row.locator( '.sb-cell-status' ) ).toBeInViewport( { ratio: 1 } );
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
