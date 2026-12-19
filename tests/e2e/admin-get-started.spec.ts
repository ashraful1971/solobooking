import { test, expect } from './support/fixtures';
import { resetData } from './support/wp';

// Parked: the checklist leaves the dashboard; C4 (v8-onboarding) replaces this spec.
test.describe.fixme( 'get started checklist', () => {
	test.beforeAll( () => {
		resetData( 'fresh' );
	} );

	test.afterAll( () => {
		resetData( 'fixture' );
	} );

	test( 'shows on a fresh install and one click creates a working booking page', async ( { page, customer } ) => {
		await page.goto( '/wp-admin/admin.php?page=solo-booking#/dashboard' );

		const checklist = page.getByRole( 'region', { name: 'Get started' } );
		await expect( checklist ).toBeVisible();
		await expect( checklist ).toContainText( '0 / 3' );
		await expect( checklist.getByText( 'Add a service' ) ).toBeVisible();
		await expect( checklist.getByText( 'Set your hours' ) ).toBeVisible();

		await checklist.getByRole( 'button', { name: 'Create my booking page' } ).click();
		await expect( page.getByText( 'Your booking page is live' ).first() ).toBeVisible();
		await expect( checklist ).toContainText( '1 / 3' );

		const href = await checklist.getByRole( 'link', { name: 'View page' } ).getAttribute( 'href' );
		expect( href ).toBeTruthy();

		await customer.goto( href as string );
		await expect( customer.getByText( 'No services are available for booking right now.' ) ).toBeVisible();

		await page.reload();
		await expect( page.getByRole( 'region', { name: 'Get started' } ) ).toContainText( '1 / 3' );
	} );
} );
