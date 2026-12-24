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
	await expect( timeButtons( customer ).filter( { hasText: /^9:00 AM$/ } ) ).toHaveCount( 0 );

	await customer.goto( booking.manage_url );
	await expect( customer.getByRole( 'heading', { name: 'Your appointment' } ) ).toBeVisible();
	await customer.getByRole( 'button', { name: 'Cancel booking' } ).click();
	await expect( customer.getByRole( 'heading', { name: 'Cancel this booking?' } ) ).toBeVisible();
	await customer.getByRole( 'button', { name: 'Keep booking' } ).click();
	await expect( customer.getByRole( 'heading', { name: 'Your appointment' } ) ).toBeVisible();
	await customer.getByRole( 'button', { name: 'Cancel booking' } ).click();
	await customer.getByRole( 'button', { name: 'Yes, cancel booking' } ).click();

	await expect( customer.getByRole( 'heading', { name: 'Booking cancelled' } ) ).toBeVisible();
	expect( findBooking( email ) ).toMatchObject( { status: 'cancelled' } );

	await customer.reload();
	await expect( customer.getByRole( 'heading', { name: 'Booking cancelled' } ) ).toBeVisible();
	await expect( customer.getByRole( 'button', { name: 'Cancel booking' } ) ).toHaveCount( 0 );

	await openBookingForm( customer );
	await pickService( customer );
	await pickDay( customer, day );
	await expect( timeButtons( customer ).filter( { hasText: /^9:00 AM$/ } ) ).toBeVisible();
} );
