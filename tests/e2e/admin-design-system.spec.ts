import type { Locator, Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import { dayAhead } from './support/dates';
import { uniqueEmail } from './support/run-id';
import { clearLayoutPreferences, ensureAdmin, resetData, seedBooking } from './support/wp';

const ADMIN = '/wp-admin/admin.php?page=solo-booking#';
const PLUGIN_STYLES = 'link[id^="solo-booking-"][rel="stylesheet"]';
const SECOND_ADMIN = { login: 'e2e-admin-two', password: 'e2e-admin-two-pass' };

const DASHBOARD_HEADING = /^Good (morning|afternoon|evening)/;

async function openScreen( page: Page, route: string, heading: string | RegExp ): Promise< void > {
	await page.goto( ADMIN + route );
	await expect(
		page.getByRole( 'heading', typeof heading === 'string' ? { level: 1, name: heading, exact: true } : { level: 1, name: heading } )
	).toBeVisible();
}

const css = ( locator: Locator, property: string ) =>
	locator.evaluate( ( el, prop ) => getComputedStyle( el ).getPropertyValue( prop ), property );

const box = async ( locator: Locator ) => {
	const rect = await locator.boundingBox();
	if ( ! rect ) {
		throw new Error( 'Element has no box' );
	}
	return rect;
};

async function savedPreference( page: Page, action: () => Promise< void > ): Promise< void > {
	const response = page.waitForResponse( r => r.url().includes( 'preferences' ) && r.request().method() === 'POST' );
	await action();
	expect( ( await response ).ok() ).toBe( true );
}

test.describe( 'admin design system', () => {
	// A site with no bookings shows first-run onboarding, so the regular dashboard needs one.
	test.beforeAll( () => resetData( 'fixture' ) );
	// The suite purges bookings after every test, so each one seeds its own.
	test.beforeEach( () => {
		clearLayoutPreferences();
		seedBooking( uniqueEmail( 'design' ), dayAhead( 1 ).iso, '10:00' );
	} );
	test.afterAll( () => {
		clearLayoutPreferences();
		resetData( 'fixture' );
	} );

	test.describe( 'native shell', () => {
		test( 'keeps the WP admin bar and menu, folds with the menu, and has no scrollbar on a short page', async ( {
			page,
		} ) => {
			await page.setViewportSize( { width: 1920, height: 1200 } );
			await openScreen( page, '/settings', 'Settings' );
			await expect( page.locator( '#wpadminbar' ) ).toBeVisible();
			await expect( page.locator( '#adminmenu' ) ).toBeVisible();

			const scroll = await page.evaluate( () => document.documentElement.scrollHeight - window.innerHeight );
			expect( scroll ).toBeLessThanOrEqual( 0 );

			const root = page.locator( '#solo-booking' );
			const expanded = await box( root );
			await page.evaluate( () => document.body.classList.add( 'folded' ) );
			const folded = await box( root );
			expect( folded.x ).toBeLessThan( expanded.x );
			expect( folded.x + folded.width ).toBeCloseTo( 1920, 0 );
		} );

		test( 'the 390px menu toggle opens the WP menu', async ( { page } ) => {
			await page.setViewportSize( { width: 390, height: 844 } );
			await openScreen( page, '/dashboard', DASHBOARD_HEADING );
			await expect( page.locator( '#adminmenu' ) ).toBeHidden();
			await page.locator( '#wp-admin-bar-menu-toggle a' ).click();
			await expect( page.locator( '#adminmenu' ) ).toBeVisible();
		} );
	} );

	test( 'in-app navigation keeps the WP submenu highlight and title in step', async ( { page } ) => {
		await openScreen( page, '/dashboard', DASHBOARD_HEADING );
		const submenu = page.locator( '#toplevel_page_solo-booking .wp-submenu' );

		await submenu.getByRole( 'link', { name: 'Clients', exact: true } ).click();
		await expect( page.getByRole( 'heading', { level: 1, name: 'Clients' } ) ).toBeVisible();
		await expect( submenu.locator( 'li.current' ) ).toHaveText( 'Clients' );
		await expect( submenu.locator( 'a[aria-current="page"]' ) ).toHaveText( 'Clients' );
		await expect( page ).toHaveTitle( /^Clients ‹ / );

		await page.goto( ADMIN + '/options' );
		await expect( page.getByRole( 'heading', { level: 1, name: 'Settings' } ) ).toBeVisible();
		await expect( submenu.locator( 'a[aria-current="page"]' ) ).toHaveText( 'Settings' );
	} );

	test.describe( 'style isolation', () => {
		test( 'WordPress form styles do not leak into the app', async ( { page } ) => {
			await openScreen( page, '/settings', 'Settings' );
			const panel = page.locator( '#sb-settings-editor' );

			for ( const control of [ panel.locator( 'input' ).first(), panel.locator( 'select' ).first(), panel.locator( 'textarea' ).first() ] ) {
				expect( await css( control, 'border-top-color' ) ).toBe( 'rgb(216, 221, 216)' );
				expect( await css( control, 'border-top-left-radius' ) ).toBe( '9px' );
				expect( await css( control, 'box-shadow' ) ).toBe( 'none' );
			}

			const save = page.getByRole( 'button', { name: 'Save changes' } );
			expect( await css( save, 'border-top-left-radius' ) ).toBe( '10px' );
			expect( await css( save, 'height' ) ).toBe( '38px' );

			const h1 = page.getByRole( 'heading', { level: 1 } );
			expect( await css( h1, 'font-size' ) ).toBe( '25px' );
			expect( await css( h1, 'font-weight' ) ).toBe( '640' );

			await page.getByRole( 'button', { name: 'Notifications', exact: true } ).click();
			const toggle = page.getByRole( 'switch' ).first();
			expect( parseFloat( await css( toggle, 'border-top-left-radius' ) ) ).toBeGreaterThan( 100 );
			expect( await css( toggle, 'width' ) ).toBe( '36px' );
		} );

		test( 'WordPress checkbox and radio marks do not leak into the app', async ( { page } ) => {
			await openScreen( page, '/settings', 'Settings' );
			await page.getByRole( 'button', { name: 'Availability', exact: true } ).click();
			const monday = page.getByRole( 'switch', { name: 'Monday' } );
			if ( ( await monday.getAttribute( 'aria-checked' ) ) !== 'true' ) {
				await monday.click();
			}
			await page.getByRole( 'button', { name: 'Copy Monday hours' } ).click();
			const checkbox = page.getByRole( 'checkbox', { name: 'Tuesday' } );
			await checkbox.check();
			await page.evaluate( () => {
				const radio = document.createElement( 'input' );
				radio.type = 'radio';
				radio.id = 'sb-probe-radio';
				radio.checked = true;
				document.querySelector( '.sb-workspace' )?.append( radio );
			} );
			const marker = ( locator: Locator ) =>
				locator.evaluate( el => getComputedStyle( el, '::before' ).getPropertyValue( 'content' ) );
			expect( await marker( checkbox ) ).toBe( 'none' );
			expect( await marker( page.locator( '#sb-probe-radio' ) ) ).toBe( 'none' );
		} );

		test( 'plugin styles do not change WordPress chrome or notices', async ( { page } ) => {
			await openScreen( page, '/dashboard', DASHBOARD_HEADING );
			await page.evaluate( () => {
				const notice = document.createElement( 'div' );
				notice.id = 'sb-probe-notice';
				notice.className = 'notice notice-info';
				notice.innerHTML =
					'<p>Probe <span class="hidden">a</span><span class="block">b</span><span class="flex">c</span><span class="fixed">d</span><span class="rounded-panel bg-primary p-6">e</span></p>';
				document.getElementById( 'solo-booking' )?.before( notice );
			} );
			// WP's own 50ms menu transitions would otherwise make the comparison flaky.
			await page.addStyleTag( { content: '* { transition: none !important; }' } );

			const snapshot = () =>
				page.evaluate( () => {
					const selectors = [
						'#wpadminbar',
						'#adminmenu',
						'#adminmenu li.current a',
						'#wpfooter',
						'#sb-probe-notice',
						'#sb-probe-notice p',
						...[ 1, 2, 3, 4, 5 ].map( n => `#sb-probe-notice span:nth-child(${ n })` ),
					];
					const props = [ 'display', 'position', 'font-family', 'font-size', 'color', 'background-color', 'padding-top', 'margin-top', 'border-top-left-radius' ];
					return selectors.map( selector => {
						const el = document.querySelector( selector );
						const style = el ? getComputedStyle( el ) : null;
						return [ selector, props.map( p => style?.getPropertyValue( p ) ) ];
					} );
				} );

			const enabled = await snapshot();
			await page.evaluate( selector => {
				document.querySelectorAll< HTMLLinkElement >( selector ).forEach( link => ( link.disabled = true ) );
			}, PLUGIN_STYLES );
			const disabled = await snapshot();
			expect( enabled ).toEqual( disabled );
		} );

		test( 'plugin styles load only on plugin screens', async ( { page } ) => {
			await page.goto( '/wp-admin/edit.php' );
			await expect( page.locator( '#wpadminbar' ) ).toBeVisible();
			await expect( page.locator( PLUGIN_STYLES ) ).toHaveCount( 0 );
			await expect( page.locator( 'body' ) ).not.toHaveClass( /sb-admin-screen/ );

			await openScreen( page, '/dashboard', DASHBOARD_HEADING );
			await expect( page.locator( 'body' ) ).toHaveClass( /sb-admin-screen/ );
		} );
	} );

	test( 'fonts are the bundled ones, immune to a theme Inter and loaded from this site', async ( { page } ) => {
		const external: string[] = [];
		page.on( 'request', request => {
			if ( request.resourceType() === 'font' && ! request.url().startsWith( new URL( page.url() || 'http://127.0.0.1' ).origin ) ) {
				external.push( request.url() );
			}
		} );
		await openScreen( page, '/dashboard', DASHBOARD_HEADING );
		const root = page.locator( '#solo-booking' );
		expect( await css( root, 'font-family' ) ).toMatch( /^"?SoloInter"?,/ );
		expect( await css( root, 'font-size' ) ).toBe( '14px' );
		expect( await page.evaluate( async () => ( await document.fonts.ready ).check( '14px SoloInter' ) ) ).toBe( true );

		const h1 = page.getByRole( 'heading', { level: 1 } );
		const before = ( await box( h1 ) ).width;
		await page.addStyleTag( { content: '@font-face { font-family: Inter; src: local("Courier New"); }' } );
		await page.evaluate( () => document.fonts.ready );
		expect( ( await box( h1 ) ).width ).toBe( before );
		expect( external ).toEqual( [] );
	} );

	test.describe( 'layout preferences', () => {
		test( 'dashboard and other screens offer their own rows', async ( { page } ) => {
			await openScreen( page, '/dashboard', DASHBOARD_HEADING );
			await page.getByRole( 'button', { name: 'Dashboard layout' } ).click();
			const dashboardRows = page.getByRole( 'dialog', { name: 'Dashboard layout' } ).getByRole( 'switch' );
			await expect( dashboardRows ).toHaveCount( 4 );
			for ( const name of [ 'Booking statistics', 'Coastal background', 'Section icons', 'Reduce motion' ] ) {
				await expect( page.getByRole( 'switch', { name } ) ).toBeVisible();
			}
			await page.keyboard.press( 'Escape' );

			await openScreen( page, '/clients', 'Clients' );
			await page.getByRole( 'button', { name: 'Page layout' } ).click();
			await expect( page.getByRole( 'dialog', { name: 'Page layout' } ).getByRole( 'switch' ) ).toHaveCount( 2 );
		} );

		test( 'changes apply at once, persist per user and survive a reload', async ( { page, browser } ) => {
			await openScreen( page, '/dashboard', DASHBOARD_HEADING );
			const backdrop = page.locator( '.sb-coastal-backdrop' );
			await expect( backdrop ).toHaveClass( /is-visible/ );

			await page.getByRole( 'button', { name: 'Dashboard layout' } ).click();
			await savedPreference( page, () => page.getByRole( 'switch', { name: 'Coastal background' } ).click() );
			await expect( backdrop ).not.toHaveClass( /is-visible/ );
			await savedPreference( page, () => page.getByRole( 'switch', { name: 'Section icons' } ).click() );
			await expect( page.locator( '#solo-booking' ) ).toHaveAttribute( 'data-sb-icons', 'off' );
			await savedPreference( page, () => page.getByRole( 'switch', { name: 'Booking statistics' } ).click() );
			await expect( page.getByRole( 'region', { name: 'Booking statistics' } ) ).toHaveCount( 0 );

			await page.reload();
			await expect( page.locator( '.sb-coastal-backdrop' ) ).not.toHaveClass( /is-visible/ );
			await expect( page.locator( '#solo-booking' ) ).toHaveAttribute( 'data-sb-icons', 'off' );

			const fresh = await browser.newContext( { storageState: await page.context().storageState() } );
			const again = await fresh.newPage();
			await openScreen( again, '/clients', 'Clients' );
			await expect( again.locator( '.sb-coastal-backdrop' ) ).not.toHaveClass( /is-visible/ );
			await fresh.close();

			ensureAdmin( SECOND_ADMIN.login, SECOND_ADMIN.password );
			const other = await browser.newContext( { storageState: { cookies: [], origins: [] } } );
			const otherPage = await other.newPage();
			await otherPage.goto( '/wp-login.php' );
			await otherPage.locator( '#user_login' ).fill( SECOND_ADMIN.login );
			await otherPage.locator( '#user_pass' ).fill( SECOND_ADMIN.password );
			await otherPage.locator( '#wp-submit' ).click();
			await expect( otherPage.locator( '#wpadminbar' ) ).toBeVisible();
			await openScreen( otherPage, '/dashboard', DASHBOARD_HEADING );
			await expect( otherPage.locator( '.sb-coastal-backdrop' ) ).toHaveClass( /is-visible/ );
			await other.close();
		} );

		test( 'a failed save reverts and says so', async ( { page } ) => {
			await page.route( '**/solo-booking/v1/preferences**', route => route.fulfill( { status: 500, body: '{}' } ) );
			await openScreen( page, '/dashboard', DASHBOARD_HEADING );
			await page.getByRole( 'button', { name: 'Dashboard layout' } ).click();
			const coastal = page.getByRole( 'switch', { name: 'Coastal background' } );
			await coastal.click();
			await expect( page.getByText( "Couldn't save layout preference", { exact: true } ) ).toBeVisible();
			await expect( coastal ).toHaveAttribute( 'aria-checked', 'true' );
			await expect( page.locator( '.sb-coastal-backdrop' ) ).toHaveClass( /is-visible/ );
		} );

		test( 'when the first of two overlapping saves fails, only it rolls back', async ( { page } ) => {
			let calls = 0;
			await page.route( '**/solo-booking/v1/preferences**', async route => {
				calls++;
				if ( calls === 1 ) {
					await new Promise( resolve => setTimeout( resolve, 600 ) );
					return route.fulfill( { status: 500, body: '{}' } );
				}
				return route.continue();
			} );
			await openScreen( page, '/dashboard', DASHBOARD_HEADING );
			await page.getByRole( 'button', { name: 'Dashboard layout' } ).click();
			await page.getByRole( 'switch', { name: 'Coastal background' } ).click();
			await page.getByRole( 'switch', { name: 'Section icons' } ).click();

			await expect( page.getByText( "Couldn't save layout preference", { exact: true } ) ).toBeVisible();
			await expect( page.getByRole( 'switch', { name: 'Coastal background' } ) ).toHaveAttribute( 'aria-checked', 'true' );
			await expect( page.getByRole( 'switch', { name: 'Section icons' } ) ).toHaveAttribute( 'aria-checked', 'false' );

			await page.unroute( '**/solo-booking/v1/preferences**' );
			await page.reload();
			await expect( page.locator( '.sb-coastal-backdrop' ) ).toHaveClass( /is-visible/ );
			await expect( page.locator( '#solo-booking' ) ).toHaveAttribute( 'data-sb-icons', 'off' );
		} );

		test( 'the menu closes on Escape and outside click, returning focus', async ( { page } ) => {
			await openScreen( page, '/clients', 'Clients' );
			const trigger = page.getByRole( 'button', { name: 'Page layout' } );
			const menu = page.getByRole( 'dialog', { name: 'Page layout' } );

			await trigger.click();
			await expect( menu ).toBeVisible();
			await page.keyboard.press( 'Escape' );
			await expect( menu ).toBeHidden();
			await expect( trigger ).toBeFocused();

			await trigger.click();
			await expect( menu ).toBeVisible();
			await page.mouse.click( 400, 500 );
			await expect( menu ).toBeHidden();
		} );

		test( 'the menu stays inside a 390px viewport', async ( { page } ) => {
			await page.setViewportSize( { width: 390, height: 844 } );
			await openScreen( page, '/dashboard', DASHBOARD_HEADING );
			await page.getByRole( 'button', { name: 'Dashboard layout' } ).click();
			const menu = await box( page.getByRole( 'dialog', { name: 'Dashboard layout' } ) );
			expect( menu.x ).toBeGreaterThanOrEqual( 0 );
			expect( menu.x + menu.width ).toBeLessThanOrEqual( 390 );
		} );
	} );

	test.describe( 'reduced motion', () => {
		const expectStill = async ( page: Page ) => {
			expect( await css( page.locator( '.sb-settings-contents' ), 'animation-name' ) ).toBe( 'none' );
			const popover = page.getByRole( 'dialog', { name: 'Page layout' } );
			expect( await css( popover, 'animation-name' ) ).toBe( 'none' );
			expect( await css( page.getByRole( 'switch' ).first(), 'transition-duration' ) ).toBe( '0s' );
		};

		test( 'follows the operating system', async ( { page } ) => {
			await page.emulateMedia( { reducedMotion: 'reduce' } );
			// Settings animates its section contents (sb-settings-arrive) on every switch.
			await openScreen( page, '/settings', 'Settings' );
			await page.getByRole( 'button', { name: 'Page layout' } ).click();
			await expectStill( page );
		} );

		test( 'follows the owner preference', async ( { page } ) => {
			await openScreen( page, '/settings', 'Settings' );
			await page.getByRole( 'button', { name: 'Page layout' } ).click();
			await savedPreference( page, () => page.getByRole( 'switch', { name: 'Reduce motion' } ).click() );
			await expect( page.locator( '#solo-booking' ) ).toHaveAttribute( 'data-sb-motion', 'reduce' );
			await expect( page.locator( '#solo-booking-portal' ) ).toHaveAttribute( 'data-sb-motion', 'reduce' );
			await expectStill( page );
		} );
	} );

	test.describe( 'geometry', () => {
		for ( const { width, height, workspace, panelTop } of [
			{ width: 1920, height: 972, workspace: 1350, panelTop: '17px' },
			{ width: 1366, height: 768, workspace: 1366 - 160 - 88, panelTop: '17px' },
		] ) {
			test( `workspace and panels at ${ width }×${ height }`, async ( { page } ) => {
				await page.setViewportSize( { width, height } );
				await openScreen( page, '/settings', 'Settings' );
				const area = await box( page.locator( '.sb-workspace' ) );
				const root = await box( page.locator( '#solo-booking' ) );
				expect( area.width ).toBeCloseTo( workspace, 0 );
				expect( area.x - root.x ).toBeCloseTo( ( root.width - workspace ) / 2, 0 );

				// Settings panels follow V8 settings.css (#directory padding 17px, editor flush), not the default panel insets.
				expect( await css( page.locator( '#sb-settings-editor' ), 'border-top-left-radius' ) ).toBe( '18px' );
				expect( await css( page.locator( '.sb-settings-nav' ), 'padding-top' ) ).toBe( panelTop );
			} );
		}

		test( 'the header wraps its actions at 820px', async ( { page } ) => {
			await page.setViewportSize( { width: 820, height: 1180 } );
			await openScreen( page, '/bookings', 'Bookings' );
			const title = await box( page.getByRole( 'heading', { level: 1 } ) );
			const action = await box( page.getByRole( 'button', { name: 'New Booking' } ) );
			expect( action.y ).toBeGreaterThan( title.y + title.height );
		} );

		test( '14px margins and 40px controls at 390px', async ( { page } ) => {
			await page.setViewportSize( { width: 390, height: 844 } );
			await openScreen( page, '/bookings', 'Bookings' );
			const area = await box( page.locator( '.sb-workspace' ) );
			expect( area.x ).toBeCloseTo( 14, 0 );
			expect( area.width ).toBeCloseTo( 390 - 28, 0 );
			expect( ( await box( page.getByRole( 'button', { name: 'Page layout' } ) ) ).height ).toBeGreaterThanOrEqual( 40 );
		} );
	} );

	test.describe( 'keyboard', () => {
		const expectRing = async ( page: Page, target: Locator ) => {
			await page.keyboard.press( 'Shift' );
			await target.focus();
			expect( await target.evaluate( el => el.matches( ':focus-visible' ) ) ).toBe( true );
			expect( await css( target, 'outline-style' ) ).toBe( 'solid' );
			expect( await css( target, 'outline-width' ) ).toBe( '2px' );
		};

		test( 'focus rings show on buttons, tabs and switches; icon buttons explain themselves', async ( { page } ) => {
			await openScreen( page, '/bookings', 'Bookings' );
			await expectRing( page, page.getByRole( 'button', { name: 'New Booking' } ) );
			await expectRing( page, page.getByRole( 'button', { name: /^Pending/ } ) );

			const trigger = page.getByRole( 'button', { name: 'Page layout' } );
			await expectRing( page, trigger );
			await expect( page.getByRole( 'tooltip', { name: 'Page layout' } ) ).toBeVisible();

			await trigger.press( 'Enter' );
			await expectRing( page, page.getByRole( 'switch', { name: 'Coastal background' } ) );
		} );

		test( 'a dialog traps focus, closes on Escape and returns focus', async ( { page } ) => {
			await openScreen( page, '/bookings', 'Bookings' );
			const opener = page.getByRole( 'button', { name: 'New Booking' } );
			await opener.click();
			const dialog = page.getByRole( 'dialog', { name: 'New Booking' } );
			await expect( dialog ).toBeVisible();

			for ( let i = 0; i < 25; i++ ) {
				await page.keyboard.press( 'Tab' );
				expect( await dialog.evaluate( el => el.contains( document.activeElement ) ) ).toBe( true );
			}
			await page.keyboard.press( 'Escape' );
			await expect( dialog ).toBeHidden();
			await expect( opener ).toBeFocused();
		} );
	} );

	test( 'overlays sit above the WP admin bar', async ( { page } ) => {
		await openScreen( page, '/bookings', 'Bookings' );
		await page.getByRole( 'button', { name: 'New Booking' } ).click();
		await expect( page.getByRole( 'dialog', { name: 'New Booking' } ) ).toBeVisible();
		const onTop = await page.evaluate( () => {
			const el = document.elementFromPoint( 300, 10 );
			return Boolean( el?.closest( '#solo-booking-portal' ) );
		} );
		expect( onTop ).toBe( true );
	} );

	test( 'right-to-left flips the layout without forcing direction', async ( { page } ) => {
		await openScreen( page, '/bookings', 'Bookings' );
		await page.evaluate( () => {
			document.documentElement.dir = 'rtl';
			const probe = document.createElementNS( 'http://www.w3.org/2000/svg', 'svg' );
			probe.setAttribute( 'class', 'rtl:-scale-x-100' );
			probe.id = 'sb-probe-icon';
			document.querySelector( '.sb-workspace' )?.append( probe );
		} );

		const title = await box( page.getByRole( 'heading', { level: 1 } ) );
		const action = await box( page.getByRole( 'button', { name: 'New Booking' } ) );
		expect( action.x ).toBeLessThan( title.x );
		expect( await css( page.locator( '#sb-probe-icon' ), 'scale' ) ).toMatch( /^-1/ );

		const forced = await page.evaluate( () =>
			[ ...document.querySelectorAll( '#solo-booking *' ) ].filter( el => getComputedStyle( el ).direction !== 'rtl' ).length
		);
		expect( forced ).toBe( 0 );
	} );

	test( 'overriding a semantic token restyles components', async ( { page } ) => {
		await openScreen( page, '/settings', 'Settings' );
		await page.getByLabel( 'Business name' ).fill( 'Token probe' );
		const save = page.getByRole( 'button', { name: 'Save changes' } );
		await page.evaluate( () => {
			const root = document.getElementById( 'solo-booking' );
			root?.style.setProperty( '--sb-color-primary', 'rgb(200, 0, 0)' );
			root?.style.setProperty( '--sb-color-primary-from', 'rgb(200, 0, 0)' );
		} );
		expect( await css( save, 'background-image' ) ).toContain( 'rgb(200, 0, 0)' );
	} );
} );
