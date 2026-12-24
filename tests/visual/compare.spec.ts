import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { emptyBookingsPair, emptyClientsPair, emptyServicesPair, onboardingPairs, pairs, viewports, visitorPairs, type Pair } from './pairs';

// Review aid, never a gate: screenshots each plugin screen next to its V8 concept page and
// writes side-by-side composites with a diff heat map to tests/visual/.output/compare/.
// `npm run visual:compare` (VISUAL_FOLDED=1 for the folded admin menu, VISUAL_PAIRS=dashboard,clients to limit it).

const ROOT = path.resolve( __dirname, '../..' );
const OUT = path.join( __dirname, '.output/compare' );
const CONCEPT_HOST = 'http://v8.local';
const WP_PATH = process.env.E2E_WP_PATH ?? '';
const FOLDED = process.env.VISUAL_FOLDED === '1';
const MIME: Record< string, string > = {
	'.html': 'text/html',
	'.css': 'text/css',
	'.js': 'text/javascript',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.woff2': 'font/woff2',
};

interface Seed {
	timezone: string;
	clock: string;
}

function seed(): Seed {
	const cli = ( process.env.E2E_WP_CLI ?? 'wp --allow-root' ).trim().split( /\s+/ );
	const output = execFileSync(
		cli[ 0 ],
		[ ...cli.slice( 1 ), `--path=${ WP_PATH }`, 'eval-file', path.join( __dirname, 'fixtures/v8-seed.php' ) ],
		{ encoding: 'utf8' }
	);
	return JSON.parse( ( output.match( /@@(.*)@@/s ) ?? [] )[ 1 ] ?? '{}' ) as Seed;
}

function applySetup( state: string ): void {
	const cli = ( process.env.E2E_WP_CLI ?? 'wp --allow-root' ).trim().split( /\s+/ );
	execFileSync(
		cli[ 0 ],
		[ ...cli.slice( 1 ), `--path=${ WP_PATH }`, 'eval-file', path.join( ROOT, 'tests/e2e/fixtures/setup-state.php' ), state ],
		{ encoding: 'utf8' }
	);
}

/** Serves the concept as if it sat in the WP root, so its ../../wp-admin links resolve. */
async function conceptContext( browser: Browser, viewport: { width: number; height: number } ): Promise< BrowserContext > {
	const context = await browser.newContext( { viewport, deviceScaleFactor: 1, locale: 'en-US' } );
	await context.route( `${ CONCEPT_HOST }/**`, async route => {
		const url = new URL( route.request().url() );
		const relative = decodeURIComponent( url.pathname );
		const file = relative.startsWith( '/design-concepts/' )
			? path.join( ROOT, relative )
			: path.join( WP_PATH, relative );
		if ( ! existsSync( file ) ) {
			return route.fulfill( { status: 404, body: '' } );
		}
		return route.fulfill( {
			body: readFileSync( file ),
			contentType: MIME[ path.extname( file ) ] ?? 'application/octet-stream',
		} );
	} );
	return context;
}

async function settle( page: Page ): Promise< void > {
	await page.evaluate( () => document.fonts.ready );
	await page.addStyleTag( {
		content: '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }',
	} );
	if ( FOLDED ) {
		await page.evaluate( () => document.body.classList.add( 'folded' ) );
	}
	await page.waitForTimeout( 300 );
}

/** Left V8, middle plugin, right per-pixel difference; returns the share of differing pixels. */
async function composite( page: Page, v8: Buffer, plugin: Buffer ): Promise< { png: Buffer; diffPercent: number } > {
	const result = await page.evaluate(
		async ( [ a, b ] ) => {
			const load = ( src: string ) =>
				new Promise< HTMLImageElement >( resolve => {
					const img = new Image();
					img.onload = () => resolve( img );
					img.src = `data:image/png;base64,${ src }`;
				} );
			const [ left, middle ] = await Promise.all( [ load( a ), load( b ) ] );
			const w = Math.max( left.width, middle.width );
			const h = Math.max( left.height, middle.height );
			const pixels = ( img: HTMLImageElement ) => {
				const c = document.createElement( 'canvas' );
				c.width = w;
				c.height = h;
				const ctx = c.getContext( '2d' ) as CanvasRenderingContext2D;
				ctx.fillStyle = '#fff';
				ctx.fillRect( 0, 0, w, h );
				ctx.drawImage( img, 0, 0 );
				return ctx.getImageData( 0, 0, w, h );
			};
			const pa = pixels( left );
			const pb = pixels( middle );
			const canvas = document.createElement( 'canvas' );
			canvas.width = w * 3;
			canvas.height = h;
			const ctx = canvas.getContext( '2d' ) as CanvasRenderingContext2D;
			ctx.putImageData( pa, 0, 0 );
			ctx.putImageData( pb, w, 0 );
			const heat = ctx.createImageData( w, h );
			let differing = 0;
			for ( let i = 0; i < pa.data.length; i += 4 ) {
				const delta =
					Math.abs( pa.data[ i ] - pb.data[ i ] ) +
					Math.abs( pa.data[ i + 1 ] - pb.data[ i + 1 ] ) +
					Math.abs( pa.data[ i + 2 ] - pb.data[ i + 2 ] );
				const grey = ( pb.data[ i ] + pb.data[ i + 1 ] + pb.data[ i + 2 ] ) / 3;
				if ( delta > 48 ) {
					differing++;
					heat.data.set( [ 230, 40, 40, 255 ], i );
				} else {
					heat.data.set( [ grey, grey, grey, 70 ], i );
				}
			}
			ctx.putImageData( heat, w * 2, 0 );
			return {
				png: canvas.toDataURL( 'image/png' ).split( ',' )[ 1 ],
				diffPercent: Math.round( ( differing / ( w * h ) ) * 10000 ) / 100,
			};
		},
		[ v8.toString( 'base64' ), plugin.toString( 'base64' ) ]
	);
	return { png: Buffer.from( result.png, 'base64' ), diffPercent: result.diffPercent };
}

test.describe.configure( { mode: 'serial' } );

test( 'compare plugin screens with the V8 concept', async ( { browser } ) => {
	test.setTimeout( 30 * 60_000 );
	if ( ! WP_PATH ) {
		throw new Error( 'Set E2E_WP_PATH to the WordPress root used by the suite.' );
	}
	const { timezone, clock } = seed();
	const suffix = FOLDED ? '-folded' : '';
	mkdirSync( OUT, { recursive: true } );
	const report: Array< { pair: string; viewport: string; diffPercent: number; file: string } > = [];
	const scratch = await browser.newPage();

	const shoot = async ( pair: Pair, viewport: { width: number; height: number } ) => {
		if ( pair.setup ) {
			applySetup( pair.setup );
		}
		const plugin = await browser.newContext( {
			viewport,
			deviceScaleFactor: 1,
			locale: 'en-US',
			timezoneId: timezone,
			storageState: process.env.E2E_AUTH_FILE ?? 'tests/e2e/.auth/admin.json',
		} );
		const p = await plugin.newPage();
		await p.clock.install( { time: new Date( clock ) } );
		await pair.before?.( p );
		if ( pair.page ) {
			// The visitor form's shadow root is closed; open it so the pair can step through the form.
			await p.addInitScript( () => {
				const attach = Element.prototype.attachShadow;
				Element.prototype.attachShadow = function ( init: ShadowRootInit ) {
					return attach.call( this, { ...init, mode: 'open' } );
				};
			} );
			await p.goto( pair.page );
			await p.locator( '#solo-booking' ).getByRole( 'heading', { level: 2, name: pair.heading } ).waitFor();
		} else {
			await p.goto( `/wp-admin/admin.php?page=solo-booking#${ pair.route }` );
			await p.getByRole( 'heading', { level: 1, name: pair.heading } ).waitFor();
		}
		await p.waitForLoadState( 'networkidle', { timeout: pair.before ? 2000 : undefined } ).catch( () => undefined );
		await pair.plugin?.( p );
		await settle( p );
		const pluginShot = await p.screenshot();
		await plugin.close();

		const concept = await conceptContext( browser, viewport );
		const c = await concept.newPage();
		await c.goto( `${ CONCEPT_HOST }/design-concepts/coast-v8/${ pair.concept }${ pair.conceptQuery ?? '' }` );
		await c.waitForLoadState( 'networkidle' );
		await pair.v8?.( c );
		await settle( c );
		const conceptShot = await c.screenshot();
		await concept.close();

		return { pluginShot, conceptShot };
	};

	const only = ( process.env.VISUAL_PAIRS ?? '' ).split( ',' ).filter( Boolean );
	for ( const pair of [ ...pairs, ...visitorPairs, emptyServicesPair, emptyBookingsPair, emptyClientsPair, ...onboardingPairs ].filter( item => ! only.length || only.includes( item.name ) ) ) {
		for ( const viewport of viewports ) {
			const label = `${ viewport.width }x${ viewport.height }${ suffix }`;
			const { pluginShot, conceptShot } = await shoot( pair, viewport );
			const { png, diffPercent } = await composite( scratch, conceptShot, pluginShot );
			const file = `${ pair.name }-${ label }.png`;
			writeFileSync( path.join( OUT, file ), png );
			report.push( { pair: pair.name, viewport: label, diffPercent, file } );
		}
	}

	const reportName = `report${ suffix }`;
	writeFileSync( path.join( OUT, `${ reportName }.json` ), JSON.stringify( report, null, 2 ) );
	writeFileSync(
		path.join( OUT, `${ reportName }.html` ),
		`<!doctype html><meta charset="utf-8"><title>V8 comparison</title><body style="font:14px system-ui;margin:24px">
<h1>Plugin vs Coast V8 (left V8 · middle plugin · right diff)</h1>
${ report
	.map(
		r => `<h2>${ r.pair } · ${ r.viewport } · ${ r.diffPercent }% differing</h2><img src="${ r.file }" style="max-width:100%;border:1px solid #ccc">`
	)
	.join( '\n' ) }`
	);
	await scratch.close();
} );
