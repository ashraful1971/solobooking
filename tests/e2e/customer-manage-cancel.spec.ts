import { test, expect } from './support/fixtures';
import { dayAhead } from './support/dates';
import { openBookingForm, pickDay, pickService, timeButtons } from './support/booking-form';
import { uniqueEmail } from './support/run-id';
import { findBooking, seedBooking } from './support/wp';

test( 'a customer cancels from the manage link and the slot opens up again', async ( { customer } ) => {
	const email = uniqueEmail( 'manage' );
	const day = dayAhead( 3 );
	const booking = seedBooking( email, day.iso, '09:00' );

	await openBookingForm( customer );
	await pickService( customer );
	await pickDay( customer, day );
	await expect( timeButtons( customer ).first() ).toBeVisible();
	await expect( customer.getByRole( 'button', { name: '9:00 AM', exact: true } ) ).toHaveCount( 0 );

	await customer.goto( booking.manage_url );
	await expect( customer.getByText( 'Your booking', { exact: true } ) ).toBeVisible();
	await customer.getByRole( 'button', { name: 'Cancel booking' } ).click();
	await expect( customer.getByText( 'Cancel this appointment? This cannot be undone.' ) ).toBeVisible();
	await customer.getByRole( 'button', { name: 'Yes, cancel it' } ).click();

	await expect( customer.getByText( 'Your booking is cancelled' ) ).toBeVisible();
	expect( findBooking( email ) ).toMatchObject( { status: 'cancelled' } );

	await customer.reload();
	await expect( customer.getByText( 'This booking was cancelled' ) ).toBeVisible();

	await openBookingForm( customer );
	await pickService( customer );
	await pickDay( customer, day );
	await expect( customer.getByRole( 'button', { name: '9:00 AM', exact: true } ) ).toBeVisible();
} );
