import type { Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import { dayAhead } from './support/dates';
import { EMAIL_PREFIX, uniqueEmail } from './support/run-id';
import { purgeBookings, seedBooking } from './support/wp';

const CLIENTS_URL = '/wp-admin/admin.php?page=solo-booking#/clients';

function shortDate( iso: string ): string {
	return new Intl.DateTimeFormat( 'en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC',
	} ).format( new Date( `${ iso }T00:00:00Z` ) );
}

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

test.describe( 'clients', () => {
	test.afterAll( () => {
		purgeBookings( EMAIL_PREFIX );
	} );

	test( 'two bookings with the same email in different case make one client; the drawer lists both', async ( { page } ) => {
		const email = uniqueEmail( 'Client-Mixed' );
		const lowerEmail = email.toLowerCase();
		const other = uniqueEmail( 'client-other' );
		seedBooking( email, dayAhead( 5 ).iso, '09:00' );
		seedBooking( lowerEmail, dayAhead( 6 ).iso, '10:00' );
		seedBooking( other, dayAhead( 7 ).iso, '11:00' );

		await page.goto( CLIENTS_URL );
		await expect( page.getByRole( 'heading', { name: 'Clients', exact: true } ) ).toBeVisible();

		await page.getByLabel( 'Search clients' ).fill( email );
		const rows = page.locator( '.sb-table-row' );
		await expect( rows ).toHaveCount( 1 );
		const row = rows.first();
		await expect( row ).toContainText( lowerEmail );
		await expect( row.locator( '.sb-count-short' ) ).toHaveText( '2' );
		await expect( page.getByText( other ) ).toHaveCount( 0 );

		await row.click();
		const drawer = page.getByRole( 'dialog', { name: 'Client Details' } );
		await expect( drawer ).toBeVisible();
		await expect( drawer ).toContainText( lowerEmail );
		await expect( drawer.getByText( '2 bookings', { exact: true } ) ).toBeVisible();

		const newer = `${ shortDate( dayAhead( 6 ).iso ) } · 10:00 AM`;
		const older = `${ shortDate( dayAhead( 5 ).iso ) } · 9:00 AM`;
		await expect( drawer ).toContainText( newer );
		await expect( drawer ).toContainText( older );
		const text = await drawer.innerText();
		expect( text.indexOf( newer ) ).toBeLessThan( text.indexOf( older ) );
	} );
} );

test.describe( 'clients on a 390px phone', () => {
	test.use( { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } );

	test( 'client cards fit with no horizontal scroll', async ( { page } ) => {
		const email = uniqueEmail( 'client-phone' );
		seedBooking( email, dayAhead( 5 ).iso, '09:00' );
		seedBooking( uniqueEmail( 'client-phone-two' ), dayAhead( 6 ).iso, '10:00' );

		await page.goto( CLIENTS_URL );
		await expect( page.getByRole( 'heading', { name: 'Clients', exact: true } ) ).toBeVisible();
		await page.getByLabel( 'Search clients' ).fill( email );

		const card = page.locator( '.sb-table-row' ).filter( { hasText: email } );
		await expect( card ).toHaveCount( 1 );
		await expect( card ).toBeInViewport( { ratio: 1 } );
		await expect( card.getByText( '1 booking', { exact: true } ) ).toBeVisible();
		await expectNoHorizontalOverflow( page );
	} );
} );
