import { test, expect, newCustomerPage } from './support/fixtures';
import type { Page } from '@playwright/test';
import { bookingForm, openBookingForm, serviceCard, stepHeading, type Design, SERVICE_NAME } from './support/booking-form';
import { currentStep, seedMenu, toDetails } from './support/visitor';
import { run, setDesign } from './support/wp';

/** What a hostile theme (or another plugin) might ship: global, element and !important rules. */
const HOSTILE_CSS = `
@font-face { font-family: Inter; src: local('DejaVu Sans Mono'), local('Courier New'); }
@font-face { font-family: Cardo; src: local('DejaVu Sans Mono'), local('Courier New'); }
html { font-size: 10px !important; line-height: 3 !important; }
body { writing-mode: vertical-lr !important; text-decoration: underline wavy red !important; text-underline-offset: 4px !important; -webkit-text-stroke: 1px red !important; }
html, body { font-family: 'Comic Sans MS', cursive !important; color: #f0f !important; letter-spacing: 3px !important; word-spacing: 9px !important; text-transform: uppercase !important; text-align: right !important; }
* { box-sizing: content-box !important; padding: 7px !important; margin: 3px !important; border: 3px dashed lime !important; font-weight: 900 !important; font-style: italic !important; color: red !important; background: yellow !important; text-shadow: 2px 2px blue !important; box-shadow: 0 0 9px red !important; visibility: visible !important; }
*::before, *::after { content: 'X' !important; color: red !important; }
div { display: flex !important; flex-direction: column-reverse !important; gap: 30px !important; }
button, input, select, textarea, [type='button'], [type='submit'] { all: unset; appearance: auto !important; font: 900 30px/1 serif !important; color: white !important; background: black !important; border-radius: 0 !important; min-height: 80px !important; width: 100% !important; text-decoration: underline !important; }
h1, h2, h3, h4, h5, h6 { font: italic 900 60px Georgia, serif !important; color: orange !important; text-decoration: line-through !important; margin: 40px !important; }
a, p, span, small, b, label, li, ul, svg, i { font-size: 25px !important; color: purple !important; display: block !important; width: 10px !important; fill: red !important; stroke: red !important; }
:focus, :focus-visible { outline: 9px solid red !important; }
#solo-booking { text-decoration: line-through !important; zoom: 1.5 !important; writing-mode: vertical-rl !important; contain: size !important; content-visibility: hidden !important; outline: 9px solid red !important; clip-path: inset(30%) !important; mask: linear-gradient(transparent, transparent) !important; mix-blend-mode: difference !important; font-size: 40px !important; line-height: 9 !important; display: flex !important; height: 5px !important; overflow: hidden !important; opacity: .7 !important; filter: blur(1px) !important; transform: rotate(2deg) !important; columns: 2 !important; float: left !important; padding: 40px !important; border: 9px solid red !important; background: black !important; --accent: red; --ink: red; --paper: black; --font-ui: serif; --round: 0; --pad: 99px; font-size: 40px !important; direction: ltr; }
#solo-booking * { color: red !important; }
`;

const PROPS = [
	'display', 'position', 'color', 'background-color', 'background-image', 'font-family', 'font-size', 'font-weight',
	'font-style', 'line-height', 'letter-spacing', 'word-spacing', 'text-transform', 'text-align', 'text-decoration-line',
	'text-shadow', 'padding-top', 'padding-inline-start', 'margin-top', 'margin-inline-start', 'border-top-width',
	'border-top-style', 'border-top-color', 'border-top-left-radius', 'box-shadow', 'opacity', 'filter', 'transform',
	'outline-style', 'visibility', 'fill', 'stroke', 'width', 'height', 'writing-mode', 'zoom', 'mix-blend-mode',
	'clip-path', 'content-visibility', '-webkit-text-stroke-width',
];

/** Every element of the form: tag, box relative to the host, and the computed values above. */
function fingerprint( page: Page ) {
	return bookingForm( page ).evaluate( ( host, props ) => {
		const origin = host.getBoundingClientRect();
		const round = ( n: number ) => Math.round( n * 2 ) / 2;
		const out = [ `host ${ round( origin.width ) }x${ round( origin.height ) }` ];
		for ( const node of host.shadowRoot!.querySelectorAll( '.container, .container *' ) ) {
			const box = node.getBoundingClientRect();
			const style = getComputedStyle( node );
			if ( ! ( node as HTMLElement ).getClientRects().length ) {
				out.push( `${ node.tagName.toLowerCase() } not rendered` );
				continue;
			}
			out.push(
				[
					node.tagName.toLowerCase() + '.' + ( node.getAttribute( 'class' ) ?? '' ),
					round( box.left - origin.left ), round( box.top - origin.top ), round( box.width ), round( box.height ),
					...props.map( prop => style.getPropertyValue( prop ) ),
				].join( '|' ),
			);
		}
		return out;
	}, PROPS );
}

const FIELDS = [ 'node', 'x', 'y', 'w', 'h', ...PROPS ];

/** Readable differences: "node field: before -> after". */
function diff( before: string[], after: string[] ): string[] {
	if ( before.length !== after.length ) {
		return [ `element count ${ before.length } -> ${ after.length }` ];
	}
	const out: string[] = [];
	before.forEach( ( line, i ) => {
		const a = line.split( '|' );
		const b = after[ i ].split( '|' );
		a.forEach( ( value, j ) => {
			if ( value !== b[ j ] ) {
				out.push( `${ a[ 0 ] } ${ FIELDS[ j ] }: ${ value } -> ${ b[ j ] }` );
			}
		} );
	} );
	return out.slice( 0, 12 );
}

/** The card's pixels, inset past its rounded corners and shadow (where the page itself shows through). */
async function shot( page: Page ) {
	const box = ( await bookingForm( page ).locator( '.frame' ).boundingBox() )!;
	const inset = 20;
	return page.screenshot( {
		animations: 'disabled',
		caret: 'hide',
		fullPage: true,
		clip: { x: box.x + inset, y: box.y + inset + ( await page.evaluate( () => window.scrollY ) ), width: box.width - 2 * inset, height: box.height - 2 * inset },
	} );
}

/** Pixels that differ by more than GPU antialiasing noise (a channel delta above 24 of 255). */
function changedPixels( page: Page, a: Buffer, b: Buffer ): Promise< { count: number; area: number } > {
	return page.evaluate(
		async ( [ first, second ] ) => {
			const decode = async ( base64: string ) => {
				const bitmap = await createImageBitmap( await ( await fetch( `data:image/png;base64,${ base64 }` ) ).blob() );
				const canvas = new OffscreenCanvas( bitmap.width, bitmap.height );
				const context = canvas.getContext( '2d' )!;
				context.drawImage( bitmap, 0, 0 );
				return context.getImageData( 0, 0, bitmap.width, bitmap.height );
			};
			const [ x, y ] = await Promise.all( [ decode( first ), decode( second ) ] );
			const area = x.width * x.height;
			if ( x.width !== y.width || x.height !== y.height ) {
				return { count: area, area };
			}
			let changed = 0;
			for ( let i = 0; i < x.data.length; i += 4 ) {
				const delta = Math.max( ...[ 0, 1, 2 ].map( c => Math.abs( x.data[ i + c ] - y.data[ i + c ] ) ) );
				changed += delta > 24 ? 1 : 0;
			}
			return { count: changed, area };
		},
		[ a.toString( 'base64' ), b.toString( 'base64' ) ],
	);
}

async function settle( page: Page ) {
	await page.mouse.move( 0, 0 );
	await bookingForm( page ).evaluate( host =>
		Promise.allSettled( ( host.shadowRoot?.getAnimations() ?? [] ).map( animation => animation.finished ) ),
	);
	await page.evaluate( () => document.fonts.ready );
	// The theme's margins can leave the mount on a fractional pixel; snap it so glyph antialiasing is comparable.
	await bookingForm( page ).evaluate( host => {
		for ( const [ side, axis ] of [ [ 'top', 'top' ], [ 'left', 'left' ] ] as const ) {
			host.style.removeProperty( `margin-${ side }` );
			const offset = host.getBoundingClientRect()[ axis ] + ( axis === 'top' ? window.scrollY : window.scrollX );
			const margin = parseFloat( getComputedStyle( host ).getPropertyValue( `margin-${ side }` ) );
			host.style.setProperty( `margin-${ side }`, `${ margin + Math.ceil( offset ) - offset }px`, 'important' );
		}
	} );
}

/** Same pixels and the same computed styles with and without the hostile stylesheet. */
async function expectUntouched( page: Page, label: string ) {
	await settle( page );
	// The theme decides how wide the mount is; pin it so only styling, not width, can differ.
	const width = await bookingForm( page ).evaluate( host => host.getBoundingClientRect().width );
	await bookingForm( page ).evaluate( ( host, w ) => host.style.setProperty( 'width', `${ w }px`, 'important' ), width );
	// Theme overlays (a fixed search button, say) are page content, not the form: keep them out of the pixels.
	const overlays = await page.addStyleTag( {
		content: 'body *:not(#solo-booking):not(:has(#solo-booking)) { visibility: hidden !important; }',
	} );
	const before = { styles: await fingerprint( page ), pixels: await shot( page ) };

	const sheet = await page.addStyleTag( { content: HOSTILE_CSS } );
	await settle( page );
	const after = { styles: await fingerprint( page ), pixels: await shot( page ) };
	expect( diff( before.styles, after.styles ), `${ label }: computed styles` ).toEqual( [] );
	// Every element's box and styles are compared exactly above; the pixels catch what styles cannot
	// (a swapped font face repaints thousands). Allow 0.1% for antialiasing noise of strokes and images.
	const changed = await changedPixels( page, before.pixels, after.pixels );
	expect( changed.count, `${ label }: pixels` ).toBeLessThanOrEqual( changed.area / 1000 );

	await sheet.evaluate( node => node.remove() );
	await overlays.evaluate( node => node.remove() );
	await bookingForm( page ).evaluate( host => {
		host.style.removeProperty( 'width' );
		host.style.removeProperty( 'margin-top' );
		host.style.removeProperty( 'margin-left' );
	} );
}

test.afterEach( () => setDesign( '' ) );

for ( const design of [ 'coast', 'bloom', 'tempo' ] as Design[] ) {
	test( `${ design }: a hostile theme stylesheet changes nothing at 390, 820 and 1366`, async ( { browser } ) => {
		setDesign( design );
		seedMenu();
		for ( const width of [ 390, 820, 1366 ] ) {
			const page = await newCustomerPage( browser, { viewport: { width, height: 900 } } );
			await openBookingForm( page );
			if ( design === 'tempo' ) {
				await bookingForm( page ).getByRole( 'button', { name: /^Change/ } ).click();
			}
			await expect( stepHeading( page ) ).toBeFocused();
			expect( await currentStep( page ) ).toBe( 'services' );
			await expectUntouched( page, `${ design } ${ width } services` );

			await serviceCard( page, SERVICE_NAME ).click();
			await expect( bookingForm( page ).locator( '.days button[data-date]' ).first() ).toBeVisible();
			await expectUntouched( page, `${ design } ${ width } time` );

			await toDetails( page );
			await expectUntouched( page, `${ design } ${ width } details` );
			await page.context().close();
		}
	} );
}

test.describe( 'classic theme (Twenty Twenty-One)', () => {
	let previous = '';
	test.beforeAll( () => {
		previous = run( [ 'theme', 'list', '--status=active', '--field=name' ] ).trim();
		if ( ! run( [ 'theme', 'list', '--field=name' ] ).split( '\n' ).includes( 'twentytwentyone' ) ) {
			run( [ 'theme', 'install', 'twentytwentyone' ] );
		}
		run( [ 'theme', 'activate', 'twentytwentyone' ] );
	} );
	test.afterAll( () => {
		run( [ 'theme', 'activate', previous ] );
	} );

	for ( const design of [ 'coast', 'bloom', 'tempo' ] as Design[] ) {
		test( `${ design }: renders in a classic theme and a hostile stylesheet changes nothing`, async ( { browser } ) => {
			setDesign( design );
			seedMenu();
			for ( const width of [ 390, 1366 ] ) {
				const page = await newCustomerPage( browser, { viewport: { width, height: 900 } } );
				await openBookingForm( page );
				expect( await page.evaluate( () => document.body.classList.contains( 'wp-theme-twentytwentyone' ) || !! document.querySelector( '#twentytwentyone-style-css' ) ) ).toBe( true );
				if ( design === 'tempo' ) {
					await bookingForm( page ).getByRole( 'button', { name: /^Change/ } ).click();
				}
				await expectUntouched( page, `classic ${ design } ${ width } services` );
				await serviceCard( page, SERVICE_NAME ).click();
				await expect( bookingForm( page ).locator( '.days button[data-date]' ).first() ).toBeVisible();
				await expectUntouched( page, `classic ${ design } ${ width } time` );
				await toDetails( page );
				await expectUntouched( page, `classic ${ design } ${ width } details` );
				await page.context().close();
			}
		} );
	}
} );

test( 'the stylesheet loads inside the shadow root and the fonts are registered on the document', async ( { customer } ) => {
	await openBookingForm( customer );
	const where = await bookingForm( customer ).evaluate( host => ( {
		inShadow: !! host.shadowRoot?.querySelector( 'link[rel="stylesheet"][href*="frontend.css"]' ),
		inDocument: !! document.querySelector( 'link[href*="build/frontend.css"]' ),
		families: [ ...document.fonts ].map( font => font.family.replace( /"/g, '' ) ),
	} ) );
	expect( where.inShadow ).toBe( true );
	expect( where.inDocument ).toBe( false );
	expect( where.families ).toEqual( expect.arrayContaining( [ 'SoloInter', 'SoloCardo' ] ) );
} );

test( 'a right-to-left site mirrors the form', async ( { customer } ) => {
	seedMenu();
	await openBookingForm( customer );
	await customer.evaluate( () => document.documentElement.setAttribute( 'dir', 'rtl' ) );
	const steps = bookingForm( customer ).locator( '.steps > span' );
	const first = await steps.first().boundingBox();
	const last = await steps.last().boundingBox();
	expect( first!.x ).toBeGreaterThan( last!.x );
	const arrow = bookingForm( customer ).locator( '.service .icon.directional' ).first();
	expect( await arrow.evaluate( node => getComputedStyle( node ).transform ) ).toBe( 'matrix(-1, 0, 0, 1, 0, 0)' );
	expect( await customer.evaluate( () => document.documentElement.scrollWidth <= document.documentElement.clientWidth ) ).toBe( true );
} );
