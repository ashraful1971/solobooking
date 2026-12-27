import { test, expect } from './support/fixtures';
import { dayAhead } from './support/dates';
import { bookingForm, fillDetails, openBookingForm, pickDayAndFirstSlot, pickService, submit, SERVICE_NAME } from './support/booking-form';
import { uniqueEmail, uniqueName } from './support/run-id';
import { findBooking } from './support/wp';

test( 'a customer books with cash and the owner sees it confirmed with the cash deposit unpaid', async ( { customer, page } ) => {
	const email = uniqueEmail( 'cash' );
	const name = uniqueName( 'Cash Customer' );

	await openBookingForm( customer );
	await pickService( customer );
	await pickDayAndFirstSlot( customer, dayAhead( 2 ) );
	await fillDetails( customer, { name, phone: '5550101', email } );
	await expect( bookingForm( customer ).getByText( '$50 at your appointment' ) ).toBeVisible();
	await submit( customer );

	await expect( bookingForm( customer ).getByRole( 'heading', { name: 'You’re booked!' } ) ).toBeVisible();
	await expect( customer.getByText( 'Thank you! Your booking is confirmed.' ) ).toBeVisible();

	expect( findBooking( email ) ).toMatchObject( { status: 'approved' } );

	await page.goto( '/wp-admin/admin.php?page=solo-booking#/bookings' );
	await page.getByLabel( 'Search bookings' ).fill( name );
	await expect( page.getByText( name ) ).toBeVisible();
	await expect( page.getByText( SERVICE_NAME ) ).toBeVisible();
	await expect( page.locator( '[data-booking]' ).first() ).toContainText( 'Confirmed' );

	await page.locator( '[data-booking]' ).first().click();
	const details = page.getByRole( 'dialog', { name: 'Booking details' } );
	await expect( details ).toContainText( '$10 · Deposit unpaid' );
	await expect( details ).toContainText( 'Cash' );
	await expect( details.getByRole( 'button', { name: 'Mark as paid' } ) ).toBeVisible();
} );
