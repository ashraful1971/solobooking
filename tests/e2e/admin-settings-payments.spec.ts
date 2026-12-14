import { test, expect } from './support/fixtures';
import { openBookingForm, SERVICE_NAME } from './support/booking-form';
import { uniqueEmail } from './support/run-id';
import { findBooking, setOption } from './support/wp';

const CASH_LABEL = 'Pay at the appointment';

test.describe( 'accept cash setting', () => {
	test.afterEach( () => {
		setOption( 'accept_cash', '1' );
	} );

	test( 'turning cash off removes it from the customer form', async ( { page, customer } ) => {
		await openBookingForm( customer );
		await expect( customer.getByText( CASH_LABEL ) ).toBeVisible();

		await page.goto( '/wp-admin/admin.php?page=solo-booking#/settings' );
		await page.getByRole( 'button', { name: 'Payments' } ).click();
		const cash = page.getByRole( 'switch', { name: 'Accept cash (pay at appointment)' } );
		await expect( cash ).toHaveAttribute( 'aria-checked', 'true' );
		await cash.click();
		await page.getByRole( 'button', { name: 'Save Changes' } ).click();
		await expect( page.getByText( /saved/i ).first() ).toBeVisible();

		await page.reload();
		await page.getByRole( 'button', { name: 'Payments' } ).click();
		await expect( page.getByRole( 'switch', { name: 'Accept cash (pay at appointment)' } ) ).toHaveAttribute( 'aria-checked', 'false' );

		await openBookingForm( customer );
		await expect( customer.getByText( CASH_LABEL ) ).toHaveCount( 0 );
		await expect( customer.getByRole( 'radio' ) ).toHaveCount( 0 );
		await expect( customer.getByText( 'Pay by card' ) ).toHaveCount( 0 );
	} );

	test( 'with no way to pay the form says so up front and offers no booking form', async ( { customer } ) => {
		const email = uniqueEmail( 'nopay' );
		setOption( 'accept_cash', '0' );

		await openBookingForm( customer );
		await customer.getByLabel( 'Service' ).selectOption( { label: SERVICE_NAME } );

		await expect( customer.getByText( "This service can't be booked online right now." ) ).toBeVisible();
		await expect( customer.getByRole( 'button', { name: 'Book now' } ) ).toHaveCount( 0 );
		await expect( customer.getByLabel( 'Name' ) ).toHaveCount( 0 );
		expect( findBooking( email ) ).toBeNull();
	} );

	test( 'settings warn the owner when paid services cannot be booked, and the checklist reflects it', async ( { page } ) => {
		setOption( 'accept_cash', '0' );

		await page.goto( '/wp-admin/admin.php?page=solo-booking#/settings' );
		await page.getByRole( 'button', { name: 'Payments' } ).click();
		await expect( page.getByRole( 'alert' ).filter( { hasText: "Customers can't book your paid services online" } ) ).toBeVisible();

		await page.goto( '/wp-admin/admin.php?page=solo-booking#/dashboard' );
		await page.reload();
		await expect( page.getByRole( 'region', { name: 'Get started' } ).getByText( 'Choose how customers pay' ) ).toBeVisible();

		setOption( 'accept_cash', '1' );
		await page.goto( '/wp-admin/admin.php?page=solo-booking#/settings' );
		await page.reload();
		await page.getByRole( 'button', { name: 'Payments' } ).click();
		await expect( page.getByText( "Customers can't book your paid services online" ) ).toHaveCount( 0 );
	} );
} );
