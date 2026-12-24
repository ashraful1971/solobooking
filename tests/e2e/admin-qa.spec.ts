import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { test, expect, newCustomerPage } from './support/fixtures';
import { bookingForm, openBookingForm, pickDay, pickService, timeButtons, type Design, SERVICE_NAME } from './support/booking-form';
import { dayAhead } from './support/dates';
import { uniqueEmail } from './support/run-id';
import { axeVisitor, seedMenu } from './support/visitor';
import { getOption, resetData, run, seedBooking, seedClientBooking, setDesign, setOption } from './support/wp';

// Layout QA that replaces the manual passes: reduced motion, ~40% longer strings (test-only
// pseudo-locale, see fixtures/qa-locale.php), right to left, 200% zoom, the folded WordPress menu,
// the phone header offset, and a business time zone that differs from the browser's.

const ADMIN = '/wp-admin/admin.php?page=solo-booking#';
const MU_DIR = path.join( process.env.E2E_WP_PATH ?? '', 'wp-content/mu-plugins' );
const MU_FILE = path.join( MU_DIR, 'solo-qa-locale.php' );
type Mode = '' | 'pseudo' | 'rtl';

/** The same accents as qa-locale.php, so English names can still find pseudo-locale controls. */
const PSEUDO: Record< string, string > = { a: 'ä', e: 'ë', i: 'ï', o: 'ö', u: 'ü', n: 'ñ', s: 'ś', A: 'Ä', E: 'Ë', O: 'Ö', U: 'Ü' };
let mode: Mode = '';
const label = ( text: string ): string | RegExp =>
	mode === 'pseudo'
		? new RegExp( '^' + [ ...text ].map( c => PSEUDO[ c ] ?? c ).join( '' ).replace( /[.*+?^${}()|[\]\\]/g, '\\$&' ) )
		: text;

function setMode( next: Mode ): void {
	mode = next;
	run( next ? [ 'option', 'update', 'solo_qa_locale', next ] : [ 'option', 'delete', 'solo_qa_locale' ] );
}

interface Screen {
	name: string;
	route: string;
	/** Opens a dialog or menu after the screen loaded; its content is then what is checked. */
	open?: ( page: Page ) => Promise< void >;
	dialog?: boolean;
}

const SCREENS: Screen[] = [
	{ name: 'dashboard', route: '/' },
	{ name: 'bookings', route: '/bookings' },
	{ name: 'new booking dialog', route: '/bookings?new=1', dialog: true },
	{ name: 'clients', route: '/clients' },
	{
		name: 'page layout menu',
		route: '/clients',
		open: async page => page.getByRole( 'button', { name: label( 'Page layout' ) } ).click(),
	},
	{ name: 'services', route: '/booking_types' },
	{
		name: 'service editor',
		route: '/booking_types',
		dialog: true,
		open: async page => page.getByRole( 'button', { name: label( 'New service' ) } ).click(),
	},
	{ name: 'payments', route: '/payments' },
	...[ 'profile', 'availability', 'payments', 'rules', 'booking-form', 'notifications', 'templates' ].map( section => ( {
		name: `settings ${ section }`,
		route: `/settings/${ section }`,
	} ) ),
	{
		name: 'client preview dialog',
		route: '/settings/availability',
		dialog: true,
		open: async page => page.getByRole( 'button', { name: label( 'Client preview' ) } ).click(),
	},
];
const TOP_LEVEL = SCREENS.filter( screen => ! screen.open && ! screen.dialog && ! screen.route.startsWith( '/settings/' ) );

async function settled( page: Page ): Promise< void > {
	await page.evaluate( () => document.fonts.ready );
	await page.evaluate( () => Promise.all( document.getAnimations().map( animation => animation.finished.catch( () => undefined ) ) ) );
}

async function show( page: Page, screen: Screen ): Promise< void > {
	await page.goto( ADMIN + screen.route );
	await expect( page.locator( '#solo-booking h1' ).first() ).toBeVisible();
	await page.waitForLoadState( 'networkidle' );
	await screen.open?.( page );
	if ( screen.dialog ) {
		await expect( page.getByRole( 'dialog' ) ).toBeVisible();
	}
	await settled( page );
}

async function horizontalOverflow( page: Page ): Promise< number > {
	return page.evaluate( () => document.documentElement.scrollWidth - window.innerWidth );
}

/** Text of buttons, tabs, links and badges that runs outside its box (ellipsis on purpose is allowed). */
async function clippedLabels( page: Page ): Promise< string[] > {
	return page.evaluate( () => {
		const out: string[] = [];
		const controls = document.querySelectorAll< HTMLElement >(
			':is(#solo-booking, #solo-booking-portal) :is(button, [role="tab"], a, [role="menuitem"], [class*="rounded-pill"], [class*="badge"])'
		);
		for ( const el of controls ) {
			const box = el.getBoundingClientRect();
			if ( ! box.width || getComputedStyle( el ).visibility === 'hidden' ) {
				continue;
			}
			const walker = document.createTreeWalker( el, NodeFilter.SHOW_TEXT );
			for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
				const parent = getComputedStyle( node.parentElement! );
				// Ellipsis on purpose, and screen-reader-only text, are not clipped labels.
				if ( ! node.textContent?.trim() || parent.textOverflow === 'ellipsis' || parent.clip !== 'auto' || parent.clipPath !== 'none' ) {
					continue;
				}
				const range = document.createRange();
				range.selectNodeContents( node );
				const text = range.getBoundingClientRect();
				if ( text.width && ( text.right > box.right + 1 || text.left < box.left - 1 ) ) {
					out.push( `${ el.tagName.toLowerCase() } "${ node.textContent.trim().slice( 0, 40 ) }" ${ Math.round( text.width ) } in ${ Math.round( box.width ) }` );
				}
			}
		}
		return out;
	} );
}

async function runningAnimations( page: Page ): Promise< string[] > {
	return page.evaluate( () =>
		document
			.getAnimations()
			.filter( animation => animation.playState === 'running' )
			.map( animation => {
				const target = ( animation.effect as KeyframeEffect | null )?.target as Element | null;
				const root = target?.getRootNode() as ShadowRoot | Document | undefined;
				const host = root instanceof ShadowRoot ? root.host : target;
				return host?.closest( '#solo-booking, #solo-booking-portal' )
					? `${ ( animation as CSSAnimation ).animationName ?? 'transition' } on ${ target?.tagName }`
					: '';
			} )
			.filter( Boolean )
	);
}

/** The last button of the open dialog can be scrolled into view (footers stay reachable). */
async function footerReachable( dialog: Locator ): Promise< void > {
	const last = dialog.getByRole( 'button' ).last();
	await last.scrollIntoViewIfNeeded();
	await expect( last ).toBeInViewport();
}


test.beforeAll( () => {
	mkdirSync( MU_DIR, { recursive: true } );
	copyFileSync( path.join( __dirname, 'fixtures/qa-locale.php' ), MU_FILE );
	// The admin screens are checked with the V8 sample business: full lists, receipts and clients.
	run( [ 'eval-file', path.join( __dirname, '../visual/fixtures/v8-seed.php' ) ] );
} );

test.afterAll( () => {
	setMode( '' );
	rmSync( MU_FILE, { force: true } );
	resetData( 'fixture' );
} );

/**
 * Serious and critical axe violations in the app and its overlays. Documented exceptions (V8 on
 * purpose, see the archived designs' known deviations): faded adjacent-month calendar days
 * (`[aria-pressed]` on the dashboard) and the day tracks' longer accessible names (`[data-date]`).
 * Booking rows (`[data-booking]`) are left out of the experimental label-in-name rule only: it
 * counts the decorative, aria-hidden avatar initials as visible label text (false positive).
 */
async function axe( page: Page, screen: Screen ): Promise< string[] > {
	const scope = () => {
		const builder = new AxeBuilder( { page } ).include( '#solo-booking' ).include( '#solo-booking-portal' );
		return screen.route === '/' ? builder.exclude( '[aria-pressed]' ) : builder;
	};
	const all = await scope().disableRules( [ 'label-content-name-mismatch' ] ).analyze();
	const names = await scope().exclude( '[data-date]' ).exclude( '[data-booking]' ).withRules( [ 'label-content-name-mismatch' ] ).analyze();
	return [ ...all.violations, ...names.violations ]
		.filter( v => v.impact === 'serious' || v.impact === 'critical' )
		.map( v => `${ v.id }: ${ v.nodes.map( n => n.target.join( ' ' ) ).join( ', ' ) }` );
}

test.describe( 'axe', () => {
	for ( const viewport of [ { width: 1366, height: 768 }, { width: 390, height: 844 } ] ) {
		for ( const screen of SCREENS ) {
			test( `${ screen.name } at ${ viewport.width }: no serious or critical violation`, async ( { page } ) => {
				await page.setViewportSize( viewport );
				await show( page, screen );
				expect( await axe( page, screen ) ).toEqual( [] );
			} );
		}
	}

	test( 'a toast passes and stays announced and closable from the keyboard', async ( { page } ) => {
		await page.route( '**/solo-booking/v1/preferences**', route => route.fulfill( { status: 500, body: '{}' } ) );
		await show( page, { name: 'clients', route: '/clients' } );
		await page.getByRole( 'button', { name: 'Page layout' } ).click();
		await page.getByRole( 'switch', { name: 'Coastal background' } ).click();
		const toast = page.locator( '#solo-booking [role="status"]' ).filter( { hasText: "Couldn't save layout preference" } );
		await expect( toast ).toBeVisible();
		await settled( page );
		expect( await axe( page, { name: 'toast', route: '/clients' } ) ).toEqual( [] );
		await expect( page.locator( '[aria-live]' ).filter( { hasText: "Couldn't save layout preference" } ) ).toHaveCount( 1 );
		await toast.focus();
		await page.keyboard.press( 'Escape' );
		await expect( toast ).toBeHidden();
	} );

	test( 'every visitor design passes at 390', async ( { browser } ) => {
		const page = await newCustomerPage( browser, { viewport: { width: 390, height: 844 } } );
		try {
			for ( const design of [ 'coast', 'bloom', 'tempo' ] as Design[] ) {
				setDesign( design );
				await openBookingForm( page );
				expect( await axeVisitor( page ), `${ design } services` ).toEqual( [] );
				// The V8 sample business: its first service, its first open day.
				const card = bookingForm( page ).locator( 'button.service' ).first();
				if ( await card.isVisible() ) {
					await card.click();
				}
				await expect( bookingForm( page ).locator( '.app[data-step="time"]' ) ).toBeVisible();
				expect( await axeVisitor( page ), `${ design } time` ).toEqual( [] );
				await bookingForm( page ).locator( '.days button[data-date]:not([disabled])' ).first().click();
				await timeButtons( page ).first().click();
				await expect( bookingForm( page ).locator( '.app[data-step="details"]' ) ).toBeVisible();
				expect( await axeVisitor( page ), `${ design } details` ).toEqual( [] );
			}
		} finally {
			setDesign( '' );
			await page.context().close();
		}
	} );
} );

test.describe( 'subset fonts', () => {
	test.afterAll( () => setOption( 'currency', 'USD' ) );

	test( 'Latin Extended names and ₹ use the bundled font; Cyrillic falls back to the system font', async ( { page }, testInfo ) => {
		setOption( 'currency', 'INR' );
		seedClientBooking( uniqueEmail( 'qa-glyph-pl' ), 24 * 60, { name: 'Łukasz Żółć', price: 450000 } );
		seedClientBooking( uniqueEmail( 'qa-glyph-ru' ), 25 * 60, { name: 'Анна Иванова', price: 125000 } );
		await page.setViewportSize( { width: 1366, height: 768 } );
		await show( page, { name: 'clients', route: '/clients' } );
		await expect( page.getByText( 'Łukasz Żółć' ).first() ).toBeVisible();
		await page.getByPlaceholder( 'Search clients' ).fill( 'Анна' );
		await expect( page.getByText( 'Анна Иванова' ).first() ).toBeVisible();
		await testInfo.attach( 'clients-glyphs', { body: await page.screenshot(), contentType: 'image/png' } );

		const widths = await page.evaluate( () => {
			const context = document.createElement( 'canvas' ).getContext( '2d' )!;
			const width = ( font: string, text: string ) => {
				context.font = font;
				return context.measureText( text ).width;
			};
			const sample = { latin: 'Łukasz Żółć ₹ €', cyrillic: 'Анна Иванова' };
			return {
				latinBundledText: width( '16px SoloInter, monospace', sample.latin ),
				latinMono: width( '16px monospace', sample.latin ),
				cyrillicBundled: width( '16px SoloInter, sans-serif', sample.cyrillic ),
				cyrillicSystem: width( '16px sans-serif', sample.cyrillic ),
			};
		} );
		// Every Latin glyph comes from SoloInter (a monospace fallback would give another width) ...
		expect( widths.latinBundledText ).not.toBeCloseTo( widths.latinMono, 0 );
		// ... and Cyrillic, outside the subset, is drawn by the system font (only the space comes from SoloInter).
		expect( Math.abs( widths.cyrillicBundled - widths.cyrillicSystem ) ).toBeLessThan( 1 );
	} );
} );

test.describe( 'reduced motion', () => {
	test.use( { viewport: { width: 1366, height: 768 } } );
	for ( const screen of SCREENS ) {
		test( `${ screen.name }: nothing animates and the content shows`, async ( { page } ) => {
			await page.emulateMedia( { reducedMotion: 'reduce' } );
			await page.goto( ADMIN + screen.route );
			await expect( page.locator( '#solo-booking h1' ).first() ).toBeVisible();
			await screen.open?.( page );
			await page.waitForTimeout( 100 );
			expect( await runningAnimations( page ) ).toEqual( [] );
			if ( screen.dialog ) {
				await expect( page.getByRole( 'dialog' ) ).toBeVisible();
			}
		} );
	}
} );

test.describe( 'long strings (pseudo-locale)', () => {
	test.beforeAll( () => setMode( 'pseudo' ) );
	test.afterAll( () => setMode( '' ) );
	for ( const viewport of [ { width: 1366, height: 768 }, { width: 390, height: 844 } ] ) {
		for ( const screen of SCREENS ) {
			test( `${ screen.name } at ${ viewport.width }: no page scroll, no clipped label`, async ( { page } ) => {
				await page.setViewportSize( viewport );
				await show( page, screen );
				await expect( page.locator( '#solo-booking h1' ).first() ).toContainText( /[äëïöüñśß]/ );
				expect( await horizontalOverflow( page ) ).toBeLessThanOrEqual( 1 );
				expect( await clippedLabels( page ) ).toEqual( [] );
			} );
		}
	}
} );

test.describe( 'right to left', () => {
	test.use( { viewport: { width: 1366, height: 768 } } );
	test.beforeAll( () => setMode( 'rtl' ) );
	test.afterAll( () => setMode( '' ) );
	for ( const screen of SCREENS ) {
		test( `${ screen.name }: mirrored without page scroll`, async ( { page } ) => {
			await show( page, screen );
			expect( await page.evaluate( () => document.documentElement.dir ) ).toBe( 'rtl' );
			expect( await horizontalOverflow( page ) ).toBeLessThanOrEqual( 1 );
			const heading = await page.locator( '#solo-booking h1' ).first().boundingBox();
			expect( heading!.x + heading!.width ).toBeGreaterThan( 1366 / 2 );
		} );
	}
} );

test.describe( '200% zoom', () => {
	test.use( { viewport: { width: 683, height: 384 }, deviceScaleFactor: 2 } );
	for ( const screen of SCREENS ) {
		test( `${ screen.name }: no page scroll and actions stay reachable`, async ( { page } ) => {
			await show( page, screen );
			expect( await horizontalOverflow( page ) ).toBeLessThanOrEqual( 1 );
			if ( screen.dialog ) {
				await footerReachable( page.getByRole( 'dialog' ) );
			}
		} );
	}
} );

test.describe( 'folded and expanded menu', () => {
	for ( const screen of TOP_LEVEL ) {
		test( `${ screen.name }: no page scroll at 961, 1024 and 1200`, async ( { page } ) => {
			for ( const width of [ 961, 1024, 1200 ] ) {
				await page.setViewportSize( { width, height: 800 } );
				await show( page, screen );
				for ( const folded of [ false, true ] ) {
					await page.evaluate( on => document.body.classList.toggle( 'folded', on ), folded );
					await page.waitForTimeout( 100 );
					expect( await horizontalOverflow( page ), `${ width } ${ folded ? 'folded' : 'expanded' }` ).toBeLessThanOrEqual( 1 );
				}
			}
		} );
	}
} );

test.describe( 'phone header', () => {
	test.use( { viewport: { width: 390, height: 844 } } );
	// V8 places the page title 42.2px below the top of the content area (its workspace padding);
	// the concept's own shell assumes a 32px admin bar where WordPress uses 46px on phones.
	for ( const screen of TOP_LEVEL ) {
		test( `${ screen.name }: the title starts where V8 puts it`, async ( { page } ) => {
			await show( page, screen );
			const offset = await page.evaluate(
				() =>
					document.querySelector( '#solo-booking h1' )!.getBoundingClientRect().top -
					document.querySelector( '#wpbody-content' )!.getBoundingClientRect().top
			);
			expect( Math.abs( offset - 42.2 ) ).toBeLessThanOrEqual( 4 );
		} );
	}
} );

test.describe( 'business time zone differs from the browser', () => {
	test.use( { timezoneId: 'Asia/Tokyo', viewport: { width: 1366, height: 768 } } );
	const saved: Record< string, string > = {};
	const email = uniqueEmail( 'qa-zone' );
	const day = dayAhead( 4 );

	test.beforeAll( () => {
		resetData( 'fixture' );
		for ( const key of [ 'business_timezone', 'timezone_mode' ] ) {
			saved[ key ] = getOption( key );
		}
		setOption( 'business_timezone', 'America/New_York' );
		setOption( 'timezone_mode', 'business' );
		seedBooking( email, day.iso, '16:00' );
	} );
	test.afterAll( () => {
		for ( const [ key, value ] of Object.entries( saved ) ) {
			setOption( key, value );
		}
	} );

	test( 'the agenda and week panel show the booking at 4:00 PM on its business day', async ( { page } ) => {
		await page.goto( `${ ADMIN }/bookings` );
		await page.getByRole( 'searchbox' ).fill( email );
		const row = page.locator( '[data-booking]' ).filter( { hasText: /4:00\s?PM/ } );
		await expect( row ).toHaveCount( 1 );
		const id = await row.getAttribute( 'data-booking' );
		const track = page.locator( `.sb-bk-track[data-date="${ day.iso }"]` );
		for ( let step = 0; step < 2 && ! ( await track.isVisible() ); step++ ) {
			await page.getByRole( 'button', { name: 'Next week' } ).click();
		}
		// In the business day's track, and in no other.
		await expect( track.locator( `[data-block="${ id }"]` ).first() ).toBeVisible();
		await expect( page.locator( `.sb-bk-track:not([data-date="${ day.iso }"]) [data-block="${ id }"]` ) ).toHaveCount( 0 );
		await row.click();
		// 16:00 in New York is the next morning in Tokyo: the booking must stay on its business day.
		const dialog = page.getByRole( 'dialog' );
		await expect( dialog ).toContainText( /4:00\s?PM/ );
		await expect( dialog ).toContainText( new RegExp( `\\b${ Number( day.iso.slice( 8 ) ) }\\b` ) );
	} );

	test( 'the admin slot picker and the visitor form offer business hours', async ( { page, browser } ) => {
		await page.goto( `${ ADMIN }/bookings?new=1` );
		const dialog = page.getByRole( 'dialog', { name: 'New booking' } );
		await dialog.getByLabel( 'Service' ).selectOption( { label: SERVICE_NAME } );
		await dialog.getByLabel( 'Date' ).fill( day.iso );
		const times = dialog.getByRole( 'region', { name: 'Available times' } ).getByRole( 'button' );
		await expect( times.first() ).toHaveText( /^9:00\s?AM/ );

		const visitor = await newCustomerPage( browser, { timezoneId: 'Asia/Tokyo', viewport: { width: 1366, height: 900 } } );
		await openBookingForm( visitor );
		await pickService( visitor );
		await pickDay( visitor, day );
		await expect( timeButtons( visitor ).first() ).toHaveText( /9:00\s?AM/ );
		await visitor.context().close();
	} );
} );

test.describe( 'visitor designs', () => {
	test.afterEach( () => setDesign( '' ) );

	const designPages = async ( page: Page, design: Design, check: ( step: string ) => Promise< void > ) => {
		setDesign( design );
		await openBookingForm( page );
		await check( `${ design } services` );
		// Any locale: steps are found by their data attributes, not their (pseudo) labels.
		await pickService( page );
		await pickDay( page, dayAhead( 2 ) );
		await timeButtons( page ).first().click();
		await expect( bookingForm( page ).locator( '.app[data-step="details"]' ) ).toBeVisible();
		await check( `${ design } details` );
	};

	for ( const [ caseName, options, qaMode ] of [
		[ 'reduced motion', { reducedMotion: 'reduce' as const, viewport: { width: 1366, height: 900 } }, '' ],
		[ 'long strings', { viewport: { width: 390, height: 844 } }, 'pseudo' ],
		[ 'right to left', { viewport: { width: 1366, height: 900 } }, 'rtl' ],
		[ '200% zoom', { viewport: { width: 683, height: 384 }, deviceScaleFactor: 2 }, '' ],
	] as const ) {
		test( `${ caseName }: every design and the manage view hold up`, async ( { browser } ) => {
			setMode( qaMode );
			seedMenu();
			const booking = seedBooking( uniqueEmail( `qa-manage-${ caseName.replace( /\W/g, '' ) }` ), dayAhead( 6 ).iso, '11:00' );
			const page = await newCustomerPage( browser, options );
			const check = async ( step: string ) => {
				await page.evaluate( () => Promise.all( document.getAnimations().map( a => a.finished.catch( () => undefined ) ) ) );
				expect( await horizontalOverflow( page ), step ).toBeLessThanOrEqual( 1 );
				if ( qaMode === 'rtl' ) {
					expect( await page.evaluate( () => document.documentElement.dir ), step ).toBe( 'rtl' );
				}
				if ( options.reducedMotion ) {
					expect( await runningAnimations( page ), step ).toEqual( [] );
				}
			};
			try {
				for ( const design of [ 'coast', 'bloom', 'tempo' ] as Design[] ) {
					await designPages( page, design, check );
				}
				await page.goto( booking.manage_url );
				await expect( bookingForm( page ).getByRole( 'heading', { level: 2 } ) ).toBeVisible();
				await check( 'manage' );
			} finally {
				setMode( '' );
				await page.context().close();
			}
		} );
	}
} );
