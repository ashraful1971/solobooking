import { test, expect } from './support/fixtures';
import { dayAhead } from './support/dates';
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
	await page.getByRole( 'button', { name: 'New booking', exact: true } ).first().click();
	const dialog = page.getByRole( 'dialog', { name: 'New booking' } );
	await dialog.getByLabel( 'Service' ).selectOption( { label: SERVICE_NAME } );
	await dialog.getByLabel( 'Date' ).fill( day.iso );
	await dialog.getByRole( 'region', { name: 'Available times' } ).getByRole( 'button' ).first().click();
	await dialog.getByLabel( 'Client name' ).fill( name );
	await dialog.getByLabel( 'Email', { exact: true } ).fill( email );
	await dialog.getByLabel( 'Phone' ).fill( '5550102' );
	await expect( dialog.getByLabel( /^Deposit/ ) ).toHaveValue( 'unpaid' );
	await dialog.getByRole( 'switch', { name: 'Email the client' } ).click();
	await dialog.getByRole( 'button', { name: 'Add booking' } ).click();
	await expect( page.getByText( 'Booking added' ).first() ).toBeVisible();

	await page.getByLabel( 'Search bookings' ).fill( name );
	await expect( page.locator( '[data-booking]' ) ).toHaveCount( 1 );
	await page.locator( '[data-booking]' ).click();

	const details = page.getByRole( 'dialog', { name: 'Booking details' } );
	await expect( details ).toContainText( 'Deposit unpaid' );
	await details.getByRole( 'button', { name: 'Mark as paid' } ).click();
	const confirm = page.getByRole( 'dialog', { name: 'Record cash payment?' } );
	await expect( confirm ).toContainText( 'Record $10 received in cash?' );
	await confirm.getByRole( 'button', { name: 'Mark as paid' } ).click();
	await expect( confirm ).toBeHidden();
	await expect( page.getByText( 'Cash payment recorded' ).first() ).toBeVisible();

	await page.reload();
	await page.getByLabel( 'Search bookings' ).fill( name );
	await expect( page.locator( '[data-booking]' ) ).toHaveCount( 1 );
	await page.locator( '[data-booking]' ).click();
	await expect( page.getByRole( 'dialog', { name: 'Booking details' } ) ).toContainText( '$10 · Deposit paid' );

	expect( await revenueCents( page ) ).toBe( before + 1000 );
} );
