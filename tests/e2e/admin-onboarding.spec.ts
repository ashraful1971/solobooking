import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './support/fixtures';
import { resetData, setupState, trashBookingPage, type SetupState } from './support/wp';

const DASHBOARD = '/wp-admin/admin.php?page=solo-booking#/dashboard';
const HERO = /open your calendar/;
const API = '**/*setup/booking_page*';

const visit = async ( page: import( '@playwright/test' ).Page, state: SetupState ) => {
	setupState( state );
	await page.goto( DASHBOARD );
	await page.reload();
};

test.describe( 'owner states', () => {
	test.afterAll( () => {
		resetData( 'fixture' );
	} );

	test( 'a new owner sees three steps, the first highlighted and publishing locked', async ( { page } ) => {
		await visit( page, 'start' );
		const hero = page.getByRole( 'region', { name: HERO } );

		await expect( hero ).toContainText( '0 of 3 steps complete' );
		await expect( hero.locator( 'li[aria-current="step"]' ) ).toContainText( 'Add a service' );
		await expect( hero.getByRole( 'listitem' ) ).toHaveCount( 3 );
		const locked = hero.getByRole( 'button', { name: 'Review page' } );
		await expect( locked ).toHaveAttribute( 'aria-disabled', 'true' );
		await locked.click( { force: true } );
		await expect( page.getByRole( 'dialog' ) ).toHaveCount( 0 );
		await expect( page.getByText( 'Cash payments enabled' ) ).toBeVisible();
		await expect( page.getByText( 'Not published' ) ).toBeVisible();
	} );

	test( 'a payment step appears only while payments are blocked', async ( { page } ) => {
		await visit( page, 'blocked' );
		const hero = page.getByRole( 'region', { name: HERO } );

		await expect( hero ).toContainText( '2 of 4 steps complete' );
		await expect( hero.locator( 'li[aria-current="step"]' ) ).toContainText( 'Choose a payment method' );
		await expect( hero.getByText( 'Cash payments enabled' ) ).toHaveCount( 0 );

		await visit( page, 'ready' );
		await expect( page.getByRole( 'region', { name: HERO } ).getByText( 'Choose a payment method' ) ).toHaveCount( 0 );
	} );

	test( 'ready to publish: the page is only created after the owner confirms, and a failure keeps setup intact', async ( { page } ) => {
		await visit( page, 'ready' );
		const hero = page.getByRole( 'region', { name: HERO } );
		await expect( hero.locator( 'li[aria-current="step"]' ) ).toContainText( 'Publish your booking page' );

		let calls = 0;
		await page.route( API, route => {
			calls++;
			return route.fulfill( { status: 500, contentType: 'application/json', body: JSON.stringify( { success: false, message: 'Nope' } ) } );
		} );

		await hero.getByRole( 'button', { name: 'Review page' } ).click();
		const dialog = page.getByRole( 'dialog', { name: 'Create your booking page?' } );
		expect( calls ).toBe( 0 );
		await dialog.getByRole( 'button', { name: 'Create page' } ).click();

		await expect( dialog.getByRole( 'alert' ) ).toContainText( 'Your setup is saved' );
		const retry = dialog.getByRole( 'button', { name: 'Try again' } );
		await expect( retry ).toBeFocused();
		await page.waitForTimeout( 500 );
		await expect( page.getByText( 'Something went wrong' ) ).toHaveCount( 0 );
		await page.keyboard.press( 'Escape' );
		await expect( dialog ).toHaveCount( 0 );
		await expect( hero ).toContainText( '2 of 3 steps complete' );

		await page.unroute( API );
		await hero.getByRole( 'button', { name: 'Review page' } ).click();
		await page.getByRole( 'button', { name: 'Create page' } ).click();
		await expect( page.getByRole( 'dialog', { name: 'Booking page created' } ) ).toBeVisible();
	} );

	test( 'two simultaneous publish requests create exactly one page', async ( { page } ) => {
		await visit( page, 'ready' );
		const results = await page.evaluate( async () => {
			const globals = ( window as unknown as { soloBooking: { rest_url: string; nonce: string } } ).soloBooking;
			const send = () =>
				fetch( `${ globals.rest_url }solo-booking/v1/setup/booking_page`, {
					method: 'POST',
					headers: { 'X-WP-Nonce': globals.nonce },
				} ).then( async res => ( await res.json() ).data as { id: number; created: boolean } );
			return Promise.all( [ send(), send() ] );
		} );

		expect( results[ 0 ].id ).toBe( results[ 1 ].id );
		expect( results.filter( result => result.created ) ).toHaveLength( 1 );
	} );

	test( 'a double click publishes once and Escape cannot dismiss the request in flight', async ( { page } ) => {
		await visit( page, 'ready' );
		let calls = 0;
		await page.route( API, async route => {
			calls++;
			await new Promise( resolve => setTimeout( resolve, 2000 ) );
			await route.continue();
		} );

		await page.getByRole( 'region', { name: HERO } ).getByRole( 'button', { name: 'Review page' } ).click();
		const confirm = page.getByRole( 'button', { name: 'Create page' } );
		await confirm.dblclick();
		await page.keyboard.press( 'Escape' );
		await expect( page.getByRole( 'dialog' ) ).toBeVisible();
		await expect( page.getByRole( 'dialog', { name: /Booking page (created|found)/ } ) ).toBeVisible();
		expect( calls ).toBe( 1 );
		await page.keyboard.press( 'Escape' );
		await expect( page.getByRole( 'dialog' ) ).toHaveCount( 0 );
		// The button that opened the dialog is gone, so focus lands on the page heading.
		await expect( page.getByRole( 'heading', { level: 1 } ) ).toBeFocused();
	} );

	test( 'ready for a first booking: share the link or add a booking', async ( { page } ) => {
		await visit( page, 'empty' );

		await expect( page.getByRole( 'heading', { name: 'Ready for your first booking' } ) ).toBeVisible();
		await expect( page.getByLabel( 'Booking link' ) ).toHaveValue( /\/book\/$/ );
		await expect( page.getByText( 'Published' ) ).toBeVisible();

		await page.getByRole( 'button', { name: 'Add a booking' } ).click();
		await expect( page ).toHaveURL( /#\/bookings$/ );
		await expect( page.getByRole( 'dialog' ) ).toBeVisible();
	} );

	test( 'an established owner with a quiet day never sees onboarding', async ( { page } ) => {
		await visit( page, 'quiet' );

		await expect( page.getByRole( 'heading', { level: 1 } ) ).toContainText( /Good (morning|afternoon|evening)/ );
		await expect( page.getByRole( 'region', { name: HERO } ) ).toHaveCount( 0 );
		await expect( page.getByText( 'so clients can book online' ) ).toHaveCount( 0 );
		await expect( page.getByRole( 'button', { name: 'Copy booking link' } ) ).toBeVisible();

		await page.goto( '/wp-admin/admin.php?page=solo-booking#/bookings' );
		await page.getByRole( 'searchbox' ).or( page.getByPlaceholder( /search/i ) ).first().fill( 'zzzz-no-match' );
		await expect( page.getByRole( 'region', { name: HERO } ) ).toHaveCount( 0 );
		await page.goto( DASHBOARD );
		await expect( page.getByRole( 'region', { name: HERO } ) ).toHaveCount( 0 );
	} );

	test( 'bookings with an incomplete setup keep the dashboard and warn narrowly', async ( { page } ) => {
		await visit( page, 'incomplete-bookings' );

		await expect( page.getByRole( 'region', { name: HERO } ) ).toHaveCount( 0 );
		await expect( page.getByText( 'Set your booking hours so clients can book online.' ) ).toBeVisible();
		await page.getByRole( 'button', { name: 'Continue' } ).click();
		await expect( page ).toHaveURL( /#\/settings\?tab=availability&step=hours/ );
		await expect( page.getByRole( 'link', { name: 'Back to setup' } ) ).toBeVisible();

		await page.getByRole( 'switch', { name: 'Monday' } ).click();
		await page.getByRole( 'button', { name: 'Save Changes' } ).click();
		await expect( page ).toHaveURL( /#\/dashboard/ );
		await expect( page.getByText( 'Set your booking hours so clients can book online.' ) ).toHaveCount( 0 );
		await expect( page.getByText( 'Publish your booking page so clients can book online.' ) ).toBeVisible();
	} );
} );

test.describe( 'booking page manager', () => {
	test.afterAll( () => {
		resetData( 'fixture' );
	} );

	test( 'shows the link, a permitted edit link and the other entry points', async ( { page } ) => {
		await visit( page, 'quiet' );
		await page.getByRole( 'button', { name: 'Booking page options' } ).click();
		const dialog = page.getByRole( 'dialog', { name: 'Booking page' } );

		await expect( dialog.getByLabel( 'Booking link' ) ).toHaveValue( /\/book\/$/ );
		await expect( dialog.getByRole( 'link', { name: /Edit page/ } ) ).toHaveAttribute( 'href', /post\.php\?post=\d+&action=edit/ );
		await expect( dialog.getByRole( 'link', { name: /Preview page/ } ) ).toHaveAttribute( 'target', '_blank' );
		await expect( dialog.getByRole( 'button', { name: 'Create page' } ) ).toHaveCount( 0 );

		await dialog.getByRole( 'button', { name: /Add to an existing page/ } ).click();
		const embed = page.getByRole( 'dialog', { name: 'Add your booking form' } );
		await expect( embed ).toContainText( 'solo-booking/booking-form' );
		await expect( embed.getByLabel( 'Shortcode' ) ).toHaveValue( '[solo-booking]' );
		await embed.getByRole( 'button', { name: 'Booking page' } ).click();

		await dialog.getByRole( 'button', { name: /Booking form settings/ } ).click();
		await expect( page ).toHaveURL( /#\/settings\?tab=booking-form/ );
		await page.getByRole( 'button', { name: /^Booking page/ } ).first().click();
		await expect( page.getByRole( 'dialog', { name: 'Booking page' } ) ).toBeVisible();
	} );

	test( 'an existing page is reused without offering to create another', async ( { page } ) => {
		await visit( page, 'existing-page' );
		await expect( page.getByRole( 'region', { name: HERO } ).getByText( 'Your booking page is published.' ) ).toBeVisible();
		await page.getByRole( 'button', { name: 'Manage page' } ).click();

		const dialog = page.getByRole( 'dialog', { name: 'Booking page' } );
		await expect( dialog.getByLabel( 'Booking link' ) ).toHaveValue( /\/book\/$/ );
		await expect( dialog.getByRole( 'button', { name: 'Create page' } ) ).toHaveCount( 0 );
	} );

	test( 'when the clipboard is unavailable the link is selected for manual copy', async ( { page } ) => {
		await page.addInitScript( () => {
			Object.defineProperty( navigator, 'clipboard', {
				value: { writeText: () => Promise.reject( new Error( 'denied' ) ) },
			} );
		} );
		await visit( page, 'quiet' );
		await page.getByRole( 'button', { name: 'Copy booking link' } ).click();

		const dialog = page.getByRole( 'dialog', { name: 'Booking page' } );
		await expect( dialog.getByRole( 'status' ).filter( { hasText: 'Text selected' } ) ).toBeVisible();
		const selected = await dialog.getByLabel( 'Booking link' ).evaluate( ( input: HTMLInputElement ) =>
			input.value.slice( input.selectionStart ?? 0, input.selectionEnd ?? 0 ),
		);
		expect( selected ).toMatch( /\/book\/$/ );
	} );

	test( 'keyboard: Escape closes the dialog and focus returns to its opener', async ( { page } ) => {
		await visit( page, 'empty' );
		const opener = page.getByRole( 'button', { name: 'See how' } );
		await opener.focus();
		await page.keyboard.press( 'Enter' );
		await expect( page.getByRole( 'dialog', { name: 'Add your booking form' } ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( page.getByRole( 'dialog' ) ).toHaveCount( 0 );
		await expect( opener ).toBeFocused();
	} );
} );

test.describe( 'layout and motion', () => {
	test.afterAll( () => {
		resetData( 'fixture' );
	} );

	test( 'the phone layout stacks without horizontal scrolling and keeps touch-sized controls', async ( { page } ) => {
		await page.setViewportSize( { width: 390, height: 844 } );
		await visit( page, 'start' );
		await expect( page.getByRole( 'region', { name: HERO } ) ).toBeVisible();

		const overflow = await page.evaluate( () => document.documentElement.scrollWidth - document.documentElement.clientWidth );
		expect( overflow ).toBeLessThanOrEqual( 0 );
		const button = await page.getByRole( 'button', { name: 'Add service' } ).boundingBox();
		const text = await page.getByText( 'Add a service' ).first().boundingBox();
		expect( button!.y ).toBeGreaterThan( text!.y );
		expect( button!.height ).toBeGreaterThanOrEqual( 38 );
	} );

	test( 'at tablet width the side panels sit under the hero', async ( { page } ) => {
		await page.setViewportSize( { width: 820, height: 1000 } );
		await visit( page, 'start' );
		const hero = await page.getByRole( 'region', { name: HERO } ).boundingBox();
		const side = await page.getByText( 'Already have a page?' ).boundingBox();
		expect( side!.y ).toBeGreaterThan( hero!.y + hero!.height );
	} );

	test( 'reduced motion removes the progress animation but keeps the text', async ( { page } ) => {
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await visit( page, 'ready' );
		await expect( page.getByText( '2 of 3 steps complete' ) ).toBeVisible();
		const names = await page.locator( 'ol' ).first().evaluate( ( list ) =>
			Array.from( list.closest( 'section' )!.querySelectorAll( 'i' ) ).map( ( el ) => getComputedStyle( el ).animationName ),
		);
		expect( names.every( name => name === 'none' ) ).toBe( true );
	} );
} );

test.describe( 'accessibility, direction and zoom', () => {
	test.afterAll( () => {
		resetData( 'fixture' );
	} );

	const violations = async ( page: import( '@playwright/test' ).Page, root = '#solo-booking' ) => {
		// V8 fades adjacent-month calendar days on purpose (see design.md, known deviations).
		const results = await new AxeBuilder( { page } ).include( root ).exclude( '[aria-pressed]' ).analyze();
		return results.violations.map( v => `${ v.id }: ${ v.nodes.map( n => n.target.join( ' ' ) ).join( ', ' ) }` );
	};

	for ( const state of [ 'start', 'blocked', 'ready', 'empty', 'incomplete-bookings' ] as const ) {
		test( `${ state } has no axe violations`, async ( { page } ) => {
			await visit( page, state );
			await expect( page.getByRole( 'heading', { level: 1 } ) ).toBeVisible();
			await page.waitForTimeout( 600 );
			expect( await violations( page ) ).toEqual( [] );
		} );
	}

	test( 'the manager, publish confirmation and embed dialogs have no axe violations', async ( { page } ) => {
		await visit( page, 'quiet' );
		await page.getByRole( 'button', { name: 'Booking page options' } ).click();
		const dialog = page.getByRole( 'dialog', { name: 'Booking page' } );
		await expect( dialog ).toBeVisible();
		await page.waitForTimeout( 400 );
		expect( await violations( page, '#solo-booking-portal' ) ).toEqual( [] );

		await dialog.getByRole( 'button', { name: /Add to an existing page/ } ).click();
		await expect( page.getByRole( 'dialog', { name: 'Add your booking form' } ) ).toBeVisible();
		await page.waitForTimeout( 400 );
		expect( await violations( page, '#solo-booking-portal' ) ).toEqual( [] );

		await visit( page, 'ready' );
		await page.getByRole( 'region', { name: HERO } ).getByRole( 'button', { name: 'Review page' } ).click();
		await expect( page.getByRole( 'dialog', { name: 'Create your booking page?' } ) ).toBeVisible();
		await page.waitForTimeout( 400 );
		expect( await violations( page, '#solo-booking-portal' ) ).toEqual( [] );
	} );

	test( 'a page trashed in WordPress reopens the publish step when the owner returns', async ( { page } ) => {
		await page.clock.install();
		await visit( page, 'empty' );
		await expect( page.getByRole( 'heading', { name: 'Ready for your first booking' } ) ).toBeVisible();

		trashBookingPage();
		await page.clock.fastForward( '00:20' );
		await page.evaluate( () => document.dispatchEvent( new Event( 'visibilitychange', { bubbles: true } ) ) );

		const hero = page.getByRole( 'region', { name: HERO } );
		await expect( hero ).toContainText( '2 of 3 steps complete' );
		await expect( hero.locator( 'li[aria-current="step"]' ) ).toContainText( 'Publish your booking page' );
	} );

	test( 'RTL mirrors the hero and 200% zoom keeps everything reachable', async ( { page } ) => {
		await visit( page, 'start' );
		await page.evaluate( () => document.documentElement.setAttribute( 'dir', 'rtl' ) );
		const hero = page.getByRole( 'region', { name: HERO } );
		await expect( hero ).toBeVisible();
		const action = await hero.getByRole( 'button', { name: 'Add service' } ).boundingBox();
		const heroBox = await hero.boundingBox();
		expect( action!.x + action!.width / 2 ).toBeLessThan( heroBox!.x + heroBox!.width / 2 );
		await page.screenshot( { path: 'tests/e2e/.output/onboarding-rtl.png' } );

		await page.evaluate( () => document.documentElement.setAttribute( 'dir', 'ltr' ) );
		await page.setViewportSize( { width: 683, height: 384 } );
		await page.evaluate( () => {
			document.documentElement.style.zoom = '2';
		} );
		await expect( hero.getByRole( 'button', { name: 'Add service' } ) ).toBeVisible();
		const overflow = await page.evaluate( () => document.documentElement.scrollWidth - document.documentElement.clientWidth );
		expect( overflow ).toBeLessThanOrEqual( 0 );
		await page.screenshot( { path: 'tests/e2e/.output/onboarding-zoom.png' } );
	} );
} );
