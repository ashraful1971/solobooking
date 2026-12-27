import path from 'node:path';
import { test, type Browser, type Page } from '@playwright/test';
import { clearRateLimits, run, setOption } from '../e2e/support/wp';

// Regenerates the WordPress.org listing screenshots in .wordpress-org/ from the V8 sample business
// (fictitious data), numbered as in readme.txt's Screenshots section. Not a test:
//   npx playwright test -c playwright.visual.config.ts wporg-screenshots.spec.ts

const ROOT = path.resolve( __dirname, '../..' );
const OUT = path.join( ROOT, '.wordpress-org' );
const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };

interface Seed {
	timezone: string;
	clock: string;
}

// A city with the same fixed offset as the seed's Etc/GMT zone, so the listing shows a familiar name.
const CITIES: Record< string, string > = {
	'-11': 'Pacific/Pago_Pago', '-10': 'Pacific/Honolulu', '-9': 'Pacific/Gambier', '-8': 'Pacific/Pitcairn',
	'-7': 'America/Phoenix', '-6': 'America/Regina', '-5': 'America/Bogota', '-4': 'America/La_Paz',
	'-3': 'America/Sao_Paulo', '-2': 'America/Noronha', '-1': 'Atlantic/Cape_Verde', '0': 'Africa/Abidjan',
	'1': 'Africa/Lagos', '2': 'Africa/Johannesburg', '3': 'Europe/Istanbul', '4': 'Asia/Dubai', '5': 'Asia/Tashkent',
	'6': 'Asia/Dhaka', '7': 'Asia/Bangkok', '8': 'Asia/Singapore', '9': 'Asia/Tokyo', '10': 'Australia/Brisbane',
	'11': 'Pacific/Noumea', '12': 'Pacific/Fiji', '13': 'Pacific/Tongatapu', '14': 'Pacific/Kiritimati',
};

function seed(): Seed {
	const output = run( [ 'eval-file', path.join( __dirname, 'fixtures/v8-seed.php' ) ] );
	const state = JSON.parse( ( output.match( /@@(.*)@@/s ) ?? [] )[ 1 ] ?? '{}' ) as Seed;
	const offset = state.timezone === 'UTC' ? '0' : String( -Number( state.timezone.replace( 'Etc/GMT', '' ) ) );
	const city = CITIES[ offset ];
	if ( city ) {
		setOption( 'business_timezone', city );
		state.timezone = city;
	}
	return state;
}

async function open( browser: Browser, state: Seed, viewport: { width: number; height: number }, admin: boolean ): Promise< Page > {
	const context = await browser.newContext( {
		viewport,
		deviceScaleFactor: 2,
		locale: 'en-US',
		timezoneId: state.timezone,
		storageState: admin ? process.env.E2E_AUTH_FILE ?? 'tests/e2e/.auth/admin.json' : { cookies: [], origins: [] },
	} );
	const page = await context.newPage();
	await page.clock.install( { time: new Date( state.clock ) } );
	// The visitor form's shadow root is closed; open it so the script can step through the form.
	await page.addInitScript( () => {
		const attach = Element.prototype.attachShadow;
		Element.prototype.attachShadow = function ( init: ShadowRootInit ) {
			return attach.call( this, { ...init, mode: 'open' } );
		};
	} );
	return page;
}

async function settle( page: Page ): Promise< void > {
	await page.waitForLoadState( 'networkidle' );
	await page.evaluate( () => document.fonts.ready );
	await page.evaluate( () => Promise.all( document.getAnimations().map( animation => animation.finished.catch( () => undefined ) ) ) );
	// Away from the admin bar, whose menus open on hover.
	await page.mouse.move( page.viewportSize()!.width - 1, page.viewportSize()!.height - 1 );
	await page.waitForTimeout( 400 );
}

async function admin( browser: Browser, state: Seed, route: string, file: number ): Promise< void > {
	const page = await open( browser, state, DESKTOP, true );
	await page.goto( `/wp-admin/admin.php?page=solo-booking#${ route }` );
	await page.locator( '#solo-booking h1' ).first().waitFor();
	await settle( page );
	await page.screenshot( { path: path.join( OUT, `screenshot-${ file }.png` ) } );
	await page.context().close();
}

async function visitor( browser: Browser, state: Seed, viewport: { width: number; height: number }, file: number ): Promise< void > {
	clearRateLimits();
	const page = await open( browser, state, viewport, false );
	await page.goto( '/book/' );
	// Theme overlays (a fixed search button) are not part of the form.
	await page.addStyleTag( { content: 'body *:not(#solo-booking):not(:has(#solo-booking)) { visibility: hidden !important; }' } );
	const form = page.locator( '#solo-booking' );
	await form.locator( 'button.service' ).first().click();
	await form.locator( '.days button[data-date]:not([disabled])' ).nth( 1 ).click();
	await form.locator( '.hours > .slots button.time' ).first().waitFor();
	await settle( page );
	await form.screenshot( { path: path.join( OUT, `screenshot-${ file }.png` ) } );
	await page.context().close();
}

test( 'WordPress.org screenshots', async ( { browser } ) => {
	test.setTimeout( 10 * 60_000 );
	const state = seed();
	const title = run( [ 'option', 'get', 'blogname' ] ).trim();
	run( [ 'option', 'update', 'blogname', 'Bennett Design Studio' ] );
	setOption( 'form_design', 'coast' );
	try {
		await visitor( browser, state, DESKTOP, 1 );
		await visitor( browser, state, PHONE, 2 );
		await admin( browser, state, '/', 3 );
		await admin( browser, state, '/bookings', 4 );
		await admin( browser, state, '/booking_types', 5 );
		await admin( browser, state, '/settings/availability', 6 );
		await admin( browser, state, '/clients', 7 );
		await admin( browser, state, '/payments', 8 );
	} finally {
		run( [ 'option', 'update', 'blogname', title ] );
	}
} );
