import { test, expect } from './support/fixtures';
import { dayAhead } from './support/dates';
import { fillDetails, openBookingForm, pickDayAndFirstSlot } from './support/booking-form';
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

	test( 'with cash off and no Stripe keys a priced booking is refused and nothing is stored', async ( { customer } ) => {
		const email = uniqueEmail( 'nopay' );
		setOption( 'accept_cash', '0' );

		await openBookingForm( customer );
		await pickDayAndFirstSlot( customer, dayAhead( 2 ) );
		await fillDetails( customer, { name: 'E2E No Payment', phone: '5550103', email } );
		await customer.getByRole( 'button', { name: 'Book now' } ).click();

		await expect( customer.getByText( 'Payment method is required.' ) ).toBeVisible();
		await expect( customer.getByText( "You're booked!" ) ).toHaveCount( 0 );
		expect( findBooking( email ) ).toBeNull();
	} );

	test( 'with no way to pay the form says so up front, before the customer fills it in', async ( { customer } ) => {
		test.fail( true, 'Known gap: the form shows no payment section and no explanation; the customer only learns after submitting.' );
		setOption( 'accept_cash', '0' );

		await openBookingForm( customer );
		await expect( customer.getByText( /payment method|online booking|not available/i ) ).toBeVisible( { timeout: 3000 } );
	} );
} );
