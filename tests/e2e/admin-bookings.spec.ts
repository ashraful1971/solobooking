import { test, expect } from './support/fixtures';
import { dayAhead } from './support/dates';
import { EMAIL_PREFIX, uniqueEmail } from './support/run-id';
import { findBooking, purgeBookings, seedBooking } from './support/wp';

const BOOKINGS_URL = '/wp-admin/admin.php?page=solo-booking#/bookings';

test.describe( 'bookings list', () => {
	test.afterAll( () => {
		purgeBookings( EMAIL_PREFIX );
	} );

	test.beforeEach( async ( { page } ) => {
		await page.goto( BOOKINGS_URL );
		await expect( page.getByLabel( 'Search bookings' ) ).toBeVisible();
	} );

	test( 'search finds a booking by customer email and shows it as Confirmed', async ( { page } ) => {
		const email = uniqueEmail( 'search' );
		seedBooking( email, dayAhead( 5 ).iso, '09:00' );

		await page.getByLabel( 'Search bookings' ).fill( email );
		await expect( page.getByText( email ) ).toBeVisible();
		await expect( page.getByText( 'Confirmed', { exact: true } ).first() ).toBeVisible();
		await expect( page.getByText( 'Approved' ) ).toHaveCount( 0 );
	} );

	test( 'a booking with a recorded payment cannot be deleted, one without can', async ( { page } ) => {
		const paidEmail = uniqueEmail( 'paid-keep' );
		const unpaidEmail = uniqueEmail( 'unpaid-drop' );
		seedBooking( paidEmail, dayAhead( 6 ).iso, '09:00', true );
		seedBooking( unpaidEmail, dayAhead( 6 ).iso, '10:00' );

		await page.getByLabel( 'Search bookings' ).fill( paidEmail );
		await expect( page.getByText( unpaidEmail ) ).toHaveCount( 0 );
		await page.getByRole( 'button', { name: 'View booking' } ).click();
		const details = page.getByRole( 'dialog', { name: 'Booking Details' } );
		await expect( details.getByRole( 'button', { name: 'Delete' } ) ).toBeDisabled();
		await expect( details ).toContainText( 'This booking has a recorded payment. Cancel it instead to keep your payment records accurate.' );

		await page.reload();
		await expect( page.getByText( paidEmail ) ).toBeVisible();
		await page.getByLabel( 'Search bookings' ).fill( unpaidEmail );
		await expect( page.getByText( paidEmail ) ).toHaveCount( 0 );
		await page.getByRole( 'button', { name: 'View booking' } ).click();
		await details.getByRole( 'button', { name: 'Delete' } ).click();
		await page.getByRole( 'alertdialog' ).getByRole( 'button', { name: 'Delete' } ).click();
		await expect( page.getByText( unpaidEmail ) ).toHaveCount( 0 );

		expect( findBooking( unpaidEmail ) ).toBeNull();
		expect( findBooking( paidEmail ) ).not.toBeNull();
	} );
} );
