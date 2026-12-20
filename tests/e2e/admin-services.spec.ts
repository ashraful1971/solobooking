import { test, expect } from './support/fixtures';
import { openBookingForm } from './support/booking-form';
import { uniqueName } from './support/run-id';

const SERVICES_URL = '/wp-admin/admin.php?page=solo-booking#/booking_types';

test.describe( 'services', () => {
	test.beforeEach( async ( { page } ) => {
		await page.goto( SERVICES_URL );
		await expect( page.getByRole( 'heading', { name: 'Services', level: 1 } ) ).toBeVisible();
	} );

	test( 'the owner creates a service and switches it off and on for customers', async ( {
		page,
		customer,
	} ) => {
		const name = uniqueName( 'Deep Dive' );

		await page.getByRole( 'button', { name: 'New service' } ).first().click();
		const dialog = page.getByRole( 'dialog', { name: 'New service' } );
		await expect( dialog.getByLabel( 'Service name' ) ).toBeFocused();
		await dialog.getByLabel( 'Service name' ).fill( name );
		await dialog.getByLabel( 'Price (USD)' ).fill( '25.50' );
		await dialog.getByRole( 'button', { name: 'Create service' } ).click();
		await expect( page.getByText( 'Service created' ).first() ).toBeVisible();

		const pick = page.locator( 'li' ).filter( { hasText: name } );
		await expect( pick ).toContainText( '$25.50' );
		await expect( pick.locator( '[data-service-pick]' ) ).toBeFocused();
		const toggle = pick.getByRole( 'switch', { name: `Active: ${ name }` } );
		await expect( toggle ).toHaveAttribute( 'aria-checked', 'true' );

		await openBookingForm( customer );
		await expect(
			customer.getByLabel( 'Service' ).locator( 'option', { hasText: name } ),
		).toHaveCount( 1 );

		await toggle.click();
		await expect( page.getByText( 'Service hidden' ).first() ).toBeVisible();
		await expect( toggle ).toHaveAttribute( 'aria-checked', 'false' );
		await page.reload();
		await expect(
			pick.getByRole( 'switch', { name: `Active: ${ name }` } ),
		).toHaveAttribute( 'aria-checked', 'false' );

		await openBookingForm( customer );
		await expect(
			customer.getByLabel( 'Service' ).locator( 'option', { hasText: name } ),
		).toHaveCount( 0 );

		await pick.getByRole( 'switch', { name: `Active: ${ name }` } ).click();
		await expect(
			pick.getByRole( 'switch', { name: `Active: ${ name }` } ),
		).toHaveAttribute( 'aria-checked', 'true' );
		await openBookingForm( customer );
		await expect(
			customer.getByLabel( 'Service' ).locator( 'option', { hasText: name } ),
		).toHaveCount( 1 );

		await pick.getByRole( 'button', { name: `More actions for ${ name }` } ).click();
		await page.getByRole( 'menuitem', { name: 'Delete service' } ).click();
		await page.getByRole( 'alertdialog' ).getByRole( 'button', { name: 'Delete service' } ).click();
		await expect( page.getByText( 'Service deleted' ).first() ).toBeVisible();
		await expect( page.locator( 'li' ).filter( { hasText: name } ) ).toHaveCount( 0 );
	} );

	test( 'an unreadable or absurd price is flagged inline and cannot be saved', async ( { page } ) => {
		await page.getByRole( 'button', { name: 'New service' } ).first().click();
		const dialog = page.getByRole( 'dialog', { name: 'New service' } );
		await dialog.getByLabel( 'Service name' ).fill( uniqueName( 'Huge Price' ) );

		for ( const bad of [ '1e400', 'abc', '99999999' ] ) {
			await dialog.getByLabel( 'Price (USD)' ).fill( bad );
			await dialog.getByLabel( 'Price (USD)' ).blur();
			await expect( dialog.getByRole( 'alert' ) ).toBeVisible();
			await expect( dialog.getByRole( 'button', { name: 'Create service' } ) ).toBeDisabled();
		}

		await dialog.getByLabel( 'Price (USD)' ).fill( '12.50' );
		await expect( dialog.getByRole( 'alert' ) ).toHaveCount( 0 );
		await expect( dialog.getByRole( 'button', { name: 'Create service' } ) ).toBeEnabled();
	} );

	test( 'a bad deposit is flagged inline and a server rejection keeps the form', async ( { page } ) => {
		const name = uniqueName( 'Bad Price' );

		await page.getByRole( 'button', { name: 'New service' } ).first().click();
		const dialog = page.getByRole( 'dialog', { name: 'New service' } );
		await dialog.getByLabel( 'Service name' ).fill( name );

		await dialog.getByLabel( 'Price (USD)' ).fill( '-5' );
		await dialog.getByLabel( 'Price (USD)' ).blur();
		await expect( dialog.getByText( 'Enter an amount of 0 or more.' ) ).toBeVisible();
		await dialog.getByLabel( 'Price (USD)' ).fill( '10.005' );
		await dialog.getByLabel( 'Price (USD)' ).blur();
		await expect( dialog.getByText( 'Use at most two decimal places.' ) ).toBeVisible();
		await expect( dialog ).toBeVisible();

		await dialog.getByLabel( 'Price (USD)' ).fill( '10' );
		await dialog.getByLabel( 'Deposit', { exact: true } ).selectOption( 'fixed' );
		await dialog.getByLabel( 'Deposit (USD)' ).fill( '20' );
		await dialog.getByLabel( 'Deposit (USD)' ).blur();
		await expect( dialog.getByText( 'The deposit cannot be more than the price.' ) ).toBeVisible();
		await expect( dialog.getByRole( 'button', { name: 'Create service' } ) ).toBeDisabled();

		await dialog.getByLabel( 'Deposit', { exact: true } ).selectOption( 'percent' );
		await dialog.getByLabel( 'Deposit (%)' ).fill( '150' );
		await dialog.getByLabel( 'Deposit (%)' ).blur();
		await expect(
			dialog.getByText( 'Enter a whole percentage from 1 to 100.' ),
		).toBeVisible();

		await dialog.getByRole( 'button', { name: 'Cancel' } ).click();
		await page.getByLabel( 'Search services' ).fill( name );
		await expect( page.getByText( 'No matching services' ) ).toBeVisible();
	} );
} );
