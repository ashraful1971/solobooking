import { test, expect } from './support/fixtures';
import { openBookingForm } from './support/booking-form';
import { uniqueName } from './support/run-id';

const SERVICES_URL = '/wp-admin/admin.php?page=solo-booking#/booking_types';

test.describe( 'services', () => {
	test.beforeEach( async ( { page } ) => {
		await page.goto( SERVICES_URL );
		await expect( page.getByRole( 'heading', { name: 'Services' } ) ).toBeVisible();
	} );

	test( 'the owner creates a service and switches it off and on for customers', async ( { page, customer } ) => {
		const name = uniqueName( 'Deep Dive' );

		await page.getByRole( 'button', { name: 'New Service' } ).first().click();
		const dialog = page.getByRole( 'dialog', { name: 'New Service' } );
		await dialog.getByLabel( 'Service Name' ).fill( name );
		await dialog.getByLabel( 'Price (USD)' ).fill( '25.50' );
		await dialog.getByRole( 'button', { name: 'Create Service' } ).click();
		await expect( page.getByText( 'Service has been created' ).first() ).toBeVisible();

		await page.reload();
		const card = page.locator( 'div' ).filter( { hasText: name } ).filter( { has: page.getByRole( 'button', { name: 'Delete' } ) } ).last();
		await expect( card ).toContainText( '$25.50' );
		const toggle = card.getByRole( 'switch', { name: `Active: ${ name }` } );
		await expect( toggle ).toHaveAttribute( 'aria-checked', 'true' );

		await openBookingForm( customer );
		await expect( customer.getByLabel( 'Service' ).locator( 'option', { hasText: name } ) ).toHaveCount( 1 );

		await toggle.click();
		await expect( toggle ).toHaveAttribute( 'aria-checked', 'false' );
		await page.reload();
		await expect( card.getByRole( 'switch', { name: `Active: ${ name }` } ) ).toHaveAttribute( 'aria-checked', 'false' );

		await openBookingForm( customer );
		await expect( customer.getByLabel( 'Service' ).locator( 'option', { hasText: name } ) ).toHaveCount( 0 );

		await card.getByRole( 'switch', { name: `Active: ${ name }` } ).click();
		await expect( card.getByRole( 'switch', { name: `Active: ${ name }` } ) ).toHaveAttribute( 'aria-checked', 'true' );
		await openBookingForm( customer );
		await expect( customer.getByLabel( 'Service' ).locator( 'option', { hasText: name } ) ).toHaveCount( 1 );

		await card.getByRole( 'button', { name: 'Delete' } ).click();
		await page.getByRole( 'alertdialog' ).getByRole( 'button', { name: 'Delete' } ).click();
		await expect( page.getByText( name ) ).toHaveCount( 0 );
	} );

	test( 'an unreadable or absurd price is flagged inline and cannot be saved', async ( { page } ) => {
		await page.getByRole( 'button', { name: 'New Service' } ).first().click();
		const dialog = page.getByRole( 'dialog', { name: 'New Service' } );
		await dialog.getByLabel( 'Service Name' ).fill( uniqueName( 'Huge Price' ) );

		for ( const bad of [ '1e400', 'abc', '99999999' ] ) {
			await dialog.getByLabel( 'Price (USD)' ).fill( bad );
			await expect( dialog.getByRole( 'alert' ) ).toBeVisible();
			await expect( dialog.getByRole( 'button', { name: 'Create Service' } ) ).toBeDisabled();
		}

		await dialog.getByLabel( 'Price (USD)' ).fill( '12.50' );
		await expect( dialog.getByRole( 'alert' ) ).toHaveCount( 0 );
		await expect( dialog.getByRole( 'button', { name: 'Create Service' } ) ).toBeEnabled();
	} );

	test( 'a bad price or deposit is rejected with a clear message and nothing is saved', async ( { page } ) => {
		const name = uniqueName( 'Bad Price' );

		await page.getByRole( 'button', { name: 'New Service' } ).first().click();
		const dialog = page.getByRole( 'dialog', { name: 'New Service' } );
		await dialog.getByLabel( 'Service Name' ).fill( name );

		await dialog.getByLabel( 'Price (USD)' ).fill( '-5' );
		await dialog.getByRole( 'button', { name: 'Create Service' } ).click();
		await expect( page.getByText( 'Price must be at least 0.' ).first() ).toBeVisible();
		await expect( dialog ).toBeVisible();

		await dialog.getByLabel( 'Price (USD)' ).fill( '10' );
		await dialog.getByRole( 'button', { name: 'Fixed amount' } ).click();
		await dialog.getByLabel( 'Deposit (USD)' ).fill( '20' );
		await dialog.getByRole( 'button', { name: 'Create Service' } ).click();
		await expect( page.getByText( 'The deposit cannot be more than the price.' ).first() ).toBeVisible();

		await dialog.getByRole( 'button', { name: 'Percent' } ).click();
		await dialog.getByLabel( 'Deposit (%)' ).fill( '150' );
		await dialog.getByRole( 'button', { name: 'Create Service' } ).click();
		await expect( page.getByText( 'A percentage deposit must be between 0 and 100.' ).first() ).toBeVisible();

		await dialog.getByRole( 'button', { name: 'Cancel' } ).click();
		await page.reload();
		await expect( page.getByText( name ) ).toHaveCount( 0 );
	} );
} );
