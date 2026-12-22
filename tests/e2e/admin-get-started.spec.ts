import { test, expect } from './support/fixtures';
import { resetData, setupState } from './support/wp';

const DASHBOARD = '/wp-admin/admin.php?page=solo-booking#/dashboard';

test.describe( 'get started journey', () => {
	test.beforeAll( () => {
		setupState( 'start' );
	} );

	test.afterAll( () => {
		resetData( 'fixture' );
	} );

	test( 'a new owner is guided from an empty site to a published booking page', async ( { page, customer } ) => {
		await page.goto( DASHBOARD );

		const hero = page.getByRole( 'region', { name: /open your calendar/ } );
		await expect( hero ).toContainText( '0 of 3 steps complete' );
		await expect( page.getByRole( 'heading', { level: 1 } ) ).toContainText( 'Welcome' );

		// Step 1: the Services editor opens straight away and returns here after a save.
		await hero.getByRole( 'button', { name: 'Add service' } ).click();
		const editor = page.getByRole( 'dialog', { name: 'New service' } );
		await expect( editor ).toBeVisible();
		// The modal hides the page behind it from the accessibility tree, the return link included.
		await expect( page.getByRole( 'link', { name: 'Back to setup', includeHidden: true } ) ).toBeAttached();
		await editor.getByLabel( 'Service name' ).fill( 'Strategy session' );
		await editor.getByLabel( 'Price (USD)' ).fill( '25' );
		await editor.getByRole( 'button', { name: 'Create service' } ).click();

		await expect( hero ).toContainText( '1 of 3 steps complete' );
		await expect( page.getByText( 'Setup updated' ).first() ).toBeVisible();

		// Step 2: hours. Nothing to save until a day is turned on (V8 disables Save on a clean draft).
		await hero.getByRole( 'button', { name: 'Set hours' } ).click();
		await expect( page.getByText( 'Save your regular working hours to continue.' ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: 'Save changes' } ) ).toBeDisabled();

		await page.getByRole( 'switch', { name: 'Monday' } ).click();
		await page.getByRole( 'button', { name: 'Save changes' } ).click();
		await expect( hero ).toContainText( '2 of 3 steps complete' );

		// Step 3: publishing needs an explicit confirmation.
		let published = 0;
		page.on( 'request', request => {
			if ( request.method() === 'POST' && request.url().includes( 'setup/booking_page' ) ) {
				published++;
			}
		} );
		await hero.getByRole( 'button', { name: 'Review page' } ).click();
		const dialog = page.getByRole( 'dialog', { name: 'Create your booking page?' } );
		await expect( dialog ).toContainText( 'adds a published page to your WordPress site' );
		expect( published ).toBe( 0 );
		await dialog.getByRole( 'button', { name: 'Create page' } ).click();

		const created = page.getByRole( 'dialog', { name: 'Booking page created' } );
		await expect( created ).toBeVisible();
		const link = await created.getByLabel( 'Booking link' ).inputValue();
		expect( published ).toBe( 1 );
		await created.getByRole( 'button', { name: 'Done' } ).click();

		// Complete with no bookings yet: the first-booking view shares the link.
		await expect( page.getByRole( 'heading', { name: 'Ready for your first booking' } ) ).toBeVisible();
		await expect( page.getByLabel( 'Booking link' ) ).toHaveValue( link );

		await customer.goto( link );
		await expect( customer.locator( 'select[data-sb-field="booking_type_id"]' ) ).toBeVisible();

		await page.reload();
		await expect( page.getByRole( 'heading', { name: 'Ready for your first booking' } ) ).toBeVisible();
	} );
} );
