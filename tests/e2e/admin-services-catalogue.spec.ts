import { test, expect } from './support/fixtures';
import { uniqueName } from './support/run-id';

const SERVICES_URL = '/wp-admin/admin.php?page=solo-booking#/booking_types';

test.describe( 'services catalogue', () => {
	test.beforeEach( async ( { page } ) => {
		await page.goto( SERVICES_URL );
		await expect( page.getByRole( 'heading', { name: 'Services', level: 1 } ) ).toBeVisible();
	} );

	async function create( page: import( '@playwright/test' ).Page, name: string, fields: Record< string, string > = {} ) {
		await page.getByRole( 'button', { name: 'New service' } ).first().click();
		const dialog = page.getByRole( 'dialog', { name: 'New service' } );
		await dialog.getByLabel( 'Service name' ).fill( name );
		for ( const [ label, value ] of Object.entries( fields ) ) {
			await dialog.getByLabel( label, { exact: true } ).fill( value );
		}
		return dialog;
	}

	test( 'details show the time on calendar and the deposit maths for the chosen service', async ( { page } ) => {
		const name = uniqueName( 'Maths' );
		const dialog = await create( page, name, { 'Price (USD)': '120' } );
		await dialog.getByLabel( 'Duration' ).selectOption( '60' );
		await dialog.getByLabel( 'Deposit', { exact: true } ).selectOption( 'percent' );
		await dialog.getByLabel( 'Deposit (%)' ).fill( '25' );
		await expect( dialog.getByText( /\$30(\.00)? deposit/ ) ).toBeVisible();
		await dialog.getByRole( 'button', { name: 'Create service' } ).click();

		const info = page.locator( '#service-info' );
		await expect( info.getByRole( 'heading', { name } ) ).toBeVisible();
		await expect( info ).toContainText( 'Deposit (25%)' );
		await expect( info ).toContainText( /\$30/ );
		await expect( info ).toContainText( 'Remaining balance' );
		await expect( info ).toContainText( /\$90/ );
	} );

	test( 'duplicate opens a hidden draft; hidden services are filtered and searchable', async ( { page } ) => {
		const name = uniqueName( 'Original' );
		await ( await create( page, name ) ).getByRole( 'button', { name: 'Create service' } ).click();
		await expect( page.locator( '#service-info' ).getByRole( 'heading', { name } ) ).toBeVisible();

		await page.getByRole( 'button', { name: 'Duplicate' } ).first().click();
		const dialog = page.getByRole( 'dialog', { name: 'Duplicate service' } );
		await expect( dialog.getByLabel( 'Service name' ) ).toHaveValue( `${ name } (copy)` );
		await expect( dialog.getByRole( 'switch', { name: 'Active' } ) ).toHaveAttribute( 'aria-checked', 'false' );
		await dialog.getByRole( 'button', { name: 'Create service' } ).click();
		await expect( page.getByText( 'Service created' ).first() ).toBeVisible();

		await page.getByRole( 'button', { name: 'Hidden', exact: true } ).click();
		await page.getByLabel( 'Search services' ).fill( name );
		await expect( page.locator( 'li' ).filter( { hasText: `${ name } (copy)` } ) ).toHaveCount( 1 );
		await expect( page.locator( 'li' ).filter( { hasText: /Original$/ } ) ).toHaveCount( 0 );

		await page.getByLabel( 'Search services' ).fill( 'zzz-no-match' );
		await page.getByRole( 'button', { name: 'Clear filters' } ).click();
		await expect( page.getByLabel( 'Search services' ) ).toHaveValue( '' );
		await expect( page.getByRole( 'button', { name: 'All services' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
	} );

	test( 'dialogs opened from the row menu never leave the page unclickable and return focus', async ( { page } ) => {
		const name = uniqueName( 'Menu' );
		await ( await create( page, name ) ).getByRole( 'button', { name: 'Create service' } ).click();
		const row = page.locator( 'li' ).filter( { hasText: name } );
		const more = row.getByRole( 'button', { name: `More actions for ${ name }` } );
		await expect( row ).toBeVisible();

		await more.click();
		await page.getByRole( 'menuitem', { name: 'Delete service' } ).click();
		await page.getByRole( 'alertdialog' ).getByRole( 'button', { name: 'Cancel' } ).click();
		await expect( more ).toBeFocused();
		await page.getByRole( 'button', { name: 'Hidden', exact: true } ).click();
		await page.getByRole( 'button', { name: 'All services' } ).click();

		await more.click();
		await page.getByRole( 'menuitem', { name: 'Edit service' } ).click();
		await expect( page.getByRole( 'dialog', { name: 'Edit service' } ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( more ).toBeFocused();
		await row.getByRole( 'switch' ).click();
		await expect( page.getByText( 'Service hidden' ).first() ).toBeVisible();
	} );

	test( 'focus returns to the details Edit button after Escape and to the switch after a toggle', async ( { page } ) => {
		const name = uniqueName( 'Focus' );
		await ( await create( page, name ) ).getByRole( 'button', { name: 'Create service' } ).click();
		const row = page.locator( 'li' ).filter( { hasText: name } );
		await expect( row ).toBeVisible();

		const edit = page.getByRole( 'button', { name: 'Edit service' } );
		await edit.click();
		await page.keyboard.press( 'Escape' );
		await expect( edit ).toBeFocused();

		const toggle = row.getByRole( 'switch' );
		await toggle.click();
		await expect( page.getByText( 'Service hidden' ).first() ).toBeVisible();
		await expect( toggle ).toBeFocused();
	} );

	test( 'client preview lists only active services and makes no booking requests', async ( { page } ) => {
		const requests: string[] = [];
		page.on( 'request', request => {
			if ( /slots|\/v1\/book(\?|$)/.test( request.url() ) ) {
				requests.push( request.url() );
			}
		} );
		const name = uniqueName( 'Preview' );
		await ( await create( page, name, { 'Price (USD)': '10' } ) ).getByRole( 'button', { name: 'Create service' } ).click();
		await expect( page.getByText( 'Service created' ).first() ).toBeVisible();

		await page.getByRole( 'button', { name: 'Client preview' } ).click();
		const preview = page.getByRole( 'dialog', { name: 'Client preview' } );
		await expect( preview.getByText( 'Choose a service' ) ).toBeVisible();
		const entry = preview.getByRole( 'button', { name: new RegExp( name ) } );
		await entry.click();
		await expect( entry ).toHaveAttribute( 'aria-expanded', 'true' );
		await expect( preview.getByText( 'Preview only. Bookings are disabled.' ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( preview ).toHaveCount( 0 );
		expect( requests ).toEqual( [] );
	} );

	test( 'a failing list shows a retryable error; a failing save keeps the form', async ( { page } ) => {
		await page.route( /booking_types\?.*status=/, route =>
			route.fulfill( { status: 500, contentType: 'application/json', body: '{"message":"Boom"}' } ),
		);
		await page.getByRole( 'button', { name: 'Hidden', exact: true } ).click();
		await expect( page.getByRole( 'button', { name: /retry|try again/i } ) ).toBeVisible();
		await page.unroute( /booking_types\?.*status=/ );

		await page.route( /booking_types$/, route =>
			route.request().method() === 'POST'
				? route.fulfill( { status: 422, contentType: 'application/json', body: '{"message":"Nope, rejected."}' } )
				: route.continue(),
		);
		const dialog = await create( page, uniqueName( 'Rejected' ) );
		await dialog.getByRole( 'button', { name: 'Create service' } ).click();
		await expect( dialog.getByText( 'Nope, rejected.' ) ).toBeVisible();
		await expect( dialog.getByLabel( 'Service name' ) ).not.toHaveValue( '' );
	} );

	for ( const width of [ 1366, 1024, 820, 390 ] ) {
		test( `fits without horizontal scroll at ${ width }px`, async ( { page } ) => {
			await page.setViewportSize( { width, height: 800 } );
			await page.goto( SERVICES_URL );
			await expect( page.getByRole( 'heading', { name: 'Services', level: 1 } ) ).toBeVisible();
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			);
			expect( overflow ).toBeLessThanOrEqual( 0 );
			if ( width === 390 ) {
				const box = await page.locator( '[role=switch]' ).first().boundingBox();
				expect( box?.height ).toBeGreaterThan( 15 );
			}
		} );
	}
} );
