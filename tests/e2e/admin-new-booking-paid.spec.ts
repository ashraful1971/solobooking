import { test, expect } from './support/fixtures';
import { dayAhead, monthsFromNow } from './support/dates';
import { SERVICE_NAME } from './support/booking-form';
import { uniqueEmail, uniqueName } from './support/run-id';
import { resetData, seedBooking } from './support/wp';

const DASHBOARD_URL = '/wp-admin/admin.php?page=solo-booking#/dashboard';
const BOOKINGS_URL = '/wp-admin/admin.php?page=solo-booking#/bookings';

async function revenueCents( page: import( '@playwright/test' ).Page ): Promise< number > {
	await page.goto( DASHBOARD_URL );
	await page.reload();
	const tile = /\$([\d,]+)(?:\.(\d\d))?\s*Payments received/i;
	const root = page.locator( '#solo-booking' );
	await expect.poll( () => root.innerText(), { message: 'Payments received not found on the dashboard' } ).toMatch( tile );
	const match = ( await root.innerText() ).match( tile ) as RegExpMatchArray;
	return Number( match[ 1 ].replace( /,/g, '' ) ) * 100 + Number( match[ 2 ] ?? 0 );
}

test( 'the owner adds an unpaid booking, marks it paid and the dashboard revenue follows', async ( { page } ) => {
	const email = uniqueEmail( 'owner' );
	const name = uniqueName( 'Walk-in' );
	const day = dayAhead( 4 );
	// With no bookings the dashboard shows first-run onboarding instead of revenue.
	resetData( 'fixture' );
	seedBooking( uniqueEmail( 'seed' ), dayAhead( 2 ).iso, '10:00' );
	const before = await revenueCents( page );

	await page.goto( BOOKINGS_URL );
	await page.getByRole( 'button', { name: 'New Booking' } ).click();
	const drawer = page.getByRole( 'dialog', { name: 'New Booking' } );
	await drawer.getByLabel( 'Service' ).selectOption( { label: SERVICE_NAME } );

	for ( let month = 0; month < monthsFromNow( day ); month++ ) {
		await drawer.getByRole( 'button', { name: /next month/i } ).click();
	}
	const ordinalLabel = day.label.replace( /(\d+),/, '$1(?:st|nd|rd|th),' );
	await drawer.getByRole( 'button', { name: new RegExp( `^${ ordinalLabel }$` ) } ).click();
	await drawer.getByRole( 'button', { name: /AM|PM/ } ).first().click();
	await drawer.getByLabel( 'Name' ).fill( name );
	await drawer.getByRole( 'textbox', { name: 'Email' } ).fill( email );
	await drawer.getByLabel( 'Phone' ).fill( '5550102' );
	await expect( drawer.getByRole( 'button', { name: 'Not paid yet' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
	await drawer.getByRole( 'switch', { name: 'Email the client' } ).click();
	await drawer.getByRole( 'button', { name: 'Add booking' } ).click();

	await page.getByLabel( 'Search bookings' ).fill( name );
	await expect( page.getByText( name ) ).toBeVisible();
	await expect( page.getByRole( 'button', { name: 'View booking' } ) ).toHaveCount( 1 );
	await page.getByRole( 'button', { name: 'View booking' } ).click();

	const details = page.getByRole( 'dialog', { name: 'Booking Details' } );
	await expect( details ).toContainText( 'Deposit unpaid' );
	await details.getByRole( 'button', { name: 'Mark as paid' } ).click();
	await expect( details.getByText( 'Deposit paid', { exact: true } ) ).toBeVisible();
	await expect( details.getByRole( 'button', { name: 'Mark as paid' } ) ).toHaveCount( 0 );

	await page.reload();
	await page.getByLabel( 'Search bookings' ).fill( name );
	await expect( page.getByRole( 'button', { name: 'View booking' } ) ).toHaveCount( 1 );
	await page.getByRole( 'button', { name: 'View booking' } ).click();
	await expect( page.getByRole( 'dialog', { name: 'Booking Details' } ).getByText( 'Deposit paid', { exact: true } ) ).toBeVisible();

	expect( await revenueCents( page ) ).toBe( before + 1000 );
} );
