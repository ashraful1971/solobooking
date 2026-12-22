import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import { uniqueName } from './support/run-id';
import { deleteScheduleExceptions, getOption, setOption } from './support/wp';

const SETTINGS = '/wp-admin/admin.php?page=solo-booking#/settings';
const OPTIONS_REQUEST = /solo-booking(\/|%2F)v1(\/|%2F)options/;
const EXCEPTIONS_REQUEST = /solo-booking(\/|%2F)v1(\/|%2F)schedule_exceptions/;
const LABEL_PREFIX = 'e2e settings';
const RESTORED = [
	'business_name',
	'currency',
	'availability',
	'form_design',
	'reminder_hours',
	'admin_email',
	'reply_to_email',
	'stripe_publishable_key',
	'stripe_secret_key',
	'stripe_webhook_secret',
];

const open = async ( page: Page, path = '' ) => {
	await page.goto( `${ SETTINGS }${ path }` );
	await expect( page.locator( '#sb-settings-heading' ) ).toBeVisible();
};
const nav = ( page: Page ) => page.getByRole( 'navigation', { name: 'Settings sections' } );
const save = ( page: Page ) => page.getByRole( 'button', { name: 'Save changes' } );
const saved = async ( page: Page ) => {
	await expect( page.getByRole( 'status' ).filter( { hasText: 'All changes saved' } ) ).toBeVisible();
};
const axe = async ( page: Page, include: string ) => {
	// Section-switch and dialog animations fade text in; scan the settled state.
	await page.evaluate( () => Promise.all( document.getAnimations().map( animation => animation.finished.catch( () => undefined ) ) ) );
	const results = await new AxeBuilder( { page } ).include( include ).analyze();
	expect( results.violations.map( v => `${ v.id }: ${ v.nodes.map( n => n.target.join( ' ' ) ).join( ', ' ) }` ) ).toEqual( [] );
};

test.describe( 'settings', () => {
	const original: Record< string, string > = {};

	test.beforeAll( () => {
		deleteScheduleExceptions( LABEL_PREFIX );
		for ( const key of RESTORED ) {
			original[ key ] = getOption( key );
		}
	} );
	test.afterEach( () => {
		for ( const key of RESTORED ) {
			setOption( key, original[ key ] );
		}
		deleteScheduleExceptions( LABEL_PREFIX );
	} );

	test( 'a saved currency shows on prices at once and an unsupported one is refused', async ( { page } ) => {
		setOption( 'currency', 'USD' );
		await open( page, '/payments' );
		await page.getByLabel( 'Currency' ).selectOption( 'EUR' );
		await save( page ).click();
		await saved( page );
		expect( getOption( 'currency' ) ).toBe( 'EUR' );

		await page.evaluate( () => {
			window.location.hash = '#/booking_types';
		} );
		await expect( page.getByRole( 'heading', { level: 1, name: 'Services' } ) ).toBeVisible();
		await expect( page.locator( '#solo-booking' ).getByText( /€\s?\d/ ).first() ).toBeVisible();
		await expect( page.locator( '#solo-booking' ).getByText( /\$\s?\d/ ) ).toHaveCount( 0 );

		const response = await page.request.post( '/index.php?rest_route=/solo-booking/v1/options', {
			headers: { 'X-WP-Nonce': await page.evaluate( () => window.soloBooking.nonce ) },
			data: { currency: 'JPY' },
		} );
		expect( response.status() ).toBe( 422 );
		expect( ( await response.json() ).errors.currency ).toBeTruthy();
		expect( getOption( 'currency' ) ).toBe( 'EUR' );
	} );

	test( 'old links land on the right section and each section has its own address', async ( { page } ) => {
		await page.goto( `${ SETTINGS }?tab=availability&step=hours` );
		await expect( page ).toHaveURL( /#\/settings\/availability\?step=hours$/ );
		await expect( page.locator( '#sb-settings-heading' ) ).toHaveText( 'Availability' );

		await page.goto( `${ SETTINGS }?tab=booking-form` );
		await expect( page ).toHaveURL( /#\/settings\/booking-form$/ );

		await nav( page ).getByRole( 'button', { name: /^Booking rules/ } ).click();
		await expect( page ).toHaveURL( /#\/settings\/rules$/ );
		await expect( page.locator( '#sb-settings-heading' ) ).toBeFocused();
		await expect( nav( page ).getByRole( 'button', { name: /^Booking rules/ } ) ).toHaveAttribute( 'aria-current', 'page' );

		await open( page, '/availability/time-off' );
		await expect( page.getByRole( 'button', { name: 'Time off & custom hours' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
	} );

	test( 'search finds a setting, jumps to it and the keyboard shortcuts work', async ( { page } ) => {
		await open( page );
		await page.locator( '#sb-settings-heading' ).focus();
		await page.keyboard.press( '/' );
		const search = page.getByRole( 'searchbox', { name: 'Search settings' } );
		await expect( search ).toBeFocused();

		await search.fill( 'reminder' );
		await expect( page.getByRole( 'status' ).filter( { hasText: /matching setting/ } ) ).toBeVisible();
		await page.keyboard.press( 'Enter' );
		await expect( page ).toHaveURL( /#\/settings\/notifications$/ );
		await expect( page.getByLabel( 'Reminder email' ) ).toBeFocused();

		await search.fill( 'zzzz nothing' );
		await expect( page.getByText( 'No settings found' ) ).toBeVisible();
		await page.getByRole( 'button', { name: 'Clear search' } ).click();
		await expect( search ).toHaveValue( '' );
		await expect( search ).toBeFocused();

		await page.getByLabel( 'Reminder email' ).selectOption( '2' );
		await page.getByLabel( 'Reminder email' ).focus();
		await page.keyboard.press( 'Control+s' );
		await saved( page );
		expect( getOption( 'reminder_hours' ) ).toBe( '2' );
	} );

	test( 'search ranks weekdays and holidays, and the slash key leaves typing alone', async ( { page } ) => {
		await page.goto( `${ SETTINGS }/nope` );
		await expect( page ).toHaveURL( /#\/settings\/profile$/ );
		await expect( page.locator( '#sb-settings-heading' ) ).toHaveText( 'Business profile' );

		const bio = page.getByLabel( 'Bio' );
		const before = await bio.inputValue();
		await bio.focus();
		await page.keyboard.press( 'End' );
		await page.keyboard.type( ' a/b' );
		await expect( bio ).toBeFocused();
		await expect( bio ).toHaveValue( `${ before } a/b` );
		await bio.fill( before );

		const search = page.getByRole( 'searchbox', { name: 'Search settings' } );
		await search.fill( 'satur' );
		await page.keyboard.press( 'Enter' );
		await expect( page ).toHaveURL( /#\/settings\/availability$/ );
		await expect( page.getByRole( 'switch', { name: 'Saturday' } ) ).toBeFocused();

		await search.fill( 'holidays' );
		await page.keyboard.press( 'ArrowDown' );
		const results = page.locator( '#sb-settings-sections button' ).first();
		await expect( results ).toBeFocused();
		await expect( results ).toContainText( /Time off/i );
		await page.keyboard.press( 'Enter' );
		await expect( page ).toHaveURL( /#\/settings\/availability\/time-off$/ );

		await search.fill( 'email' );
		await page.keyboard.press( 'Escape' );
		await expect( search ).toHaveValue( '' );
		await expect( search ).not.toBeFocused();
		await expect( nav( page ).getByRole( 'button', { name: /^Availability/ } ) ).toHaveAttribute( 'aria-current', 'page' );
	} );

	test( 'typing a value back removes its unsaved mark', async ( { page } ) => {
		await open( page, '/profile' );
		const name = page.getByLabel( 'Business name' );
		const value = await name.inputValue();
		await name.fill( `${ value }x` );
		await expect( nav( page ).getByRole( 'img', { name: 'Unsaved changes' } ) ).toHaveCount( 1 );
		await expect( save( page ) ).toBeEnabled();
		await name.fill( value );
		await expect( nav( page ).getByRole( 'img', { name: 'Unsaved changes' } ) ).toHaveCount( 0 );
		await saved( page );
		await expect( save( page ) ).toBeDisabled();
	} );

	test( 'leaving with unsaved changes asks first, and a clean screen leaves at once', async ( { page } ) => {
		await open( page, '/profile' );
		await page.locator( '#adminmenu a', { hasText: 'Clients' } ).first().click();
		await expect( page ).toHaveURL( /#\/clients/ );
		await expect( page.getByRole( 'alertdialog', { name: 'Leave without saving?' } ) ).toHaveCount( 0 );

		await open( page, '/profile' );
		await page.getByLabel( 'Business name' ).fill( uniqueName( 'Studio' ) );
		await page.locator( '#adminmenu a', { hasText: 'Clients' } ).first().click();
		const leave = page.getByRole( 'alertdialog', { name: 'Leave without saving?' } );
		await leave.getByRole( 'button', { name: /^Leave/ } ).click();
		await expect( page ).toHaveURL( /#\/clients/ );
		expect( getOption( 'business_name' ) ).toBe( original.business_name );

		await open( page, '/profile' );
		await page.getByLabel( 'Business name' ).fill( uniqueName( 'Studio' ) );
		const dialog = new Promise< string >( resolve =>
			page.once( 'dialog', async prompt => {
				resolve( prompt.type() );
				await prompt.accept();
			} ),
		);
		await page.close( { runBeforeUnload: true } );
		expect( await dialog ).toBe( 'beforeunload' );
	} );

	test( 'unsaved changes are marked per section, can be discarded and are guarded on leave', async ( { page } ) => {
		await open( page, '/profile' );
		await page.getByLabel( 'Business name' ).fill( uniqueName( 'Studio' ) );
		await nav( page ).getByRole( 'button', { name: /^Booking form/ } ).click();
		await page.getByRole( 'button', { name: /Service cards/ } ).click();

		await expect( page.getByRole( 'status' ).filter( { hasText: 'Unsaved changes in 2 sections' } ) ).toBeVisible();
		await expect( nav( page ).getByRole( 'img', { name: 'Unsaved changes' } ) ).toHaveCount( 2 );

		await page.locator( '#adminmenu a', { hasText: 'Clients' } ).first().click();
		const leave = page.getByRole( 'alertdialog', { name: 'Leave without saving?' } );
		await expect( leave ).toBeVisible();
		await leave.getByRole( 'button', { name: 'Keep editing' } ).click();
		await expect( page ).toHaveURL( /#\/settings\/booking-form$/ );

		const discard = page.getByRole( 'button', { name: 'Discard' } );
		await discard.click();
		const dialog = page.getByRole( 'alertdialog', { name: 'Discard changes?' } );
		await expect( dialog ).toContainText( 'business profile, booking form' );
		await dialog.getByRole( 'button', { name: 'Keep editing' } ).click();
		await expect( discard ).toBeFocused();

		await discard.click();
		await dialog.getByRole( 'button', { name: 'Discard changes' } ).click();
		await saved( page );
		await expect( page.locator( '#sb-settings-heading' ) ).toBeFocused();
		await expect( page.getByRole( 'button', { name: /Service cards/ } ) ).toHaveAttribute( 'aria-pressed', original.form_design === 'bloom' ? 'true' : 'false' );
	} );

	test( 'emails are checked on blur and on save, and the server confirms them', async ( { page } ) => {
		await open( page, '/notifications' );
		const replyTo = page.getByLabel( 'Reply-to email' );
		await replyTo.fill( 'not-an-email' );
		await expect( page.getByText( 'Enter a valid email address.' ) ).toHaveCount( 0 );
		await replyTo.blur();
		await expect( page.getByRole( 'alert' ).filter( { hasText: 'Enter a valid email address.' } ) ).toBeVisible();
		await expect( replyTo ).toHaveAttribute( 'aria-invalid', 'true' );

		await nav( page ).getByRole( 'button', { name: /^Business profile/ } ).click();
		await save( page ).click();
		await expect( page ).toHaveURL( /#\/settings\/notifications$/ );
		await expect( replyTo ).toBeFocused();

		await replyTo.fill( 'hello@example.com' );
		await expect( page.getByText( 'Enter a valid email address.' ) ).toHaveCount( 0 );
		await save( page ).click();
		await saved( page );
		expect( getOption( 'reply_to_email' ) ).toBe( 'hello@example.com' );
	} );

	test( 'weekly hours and a day off are saved together and shown in the client preview', async ( { page } ) => {
		const label = uniqueName( LABEL_PREFIX );
		await open( page, '/availability' );

		const monday = page.getByRole( 'switch', { name: 'Monday' } );
		if ( ( await monday.getAttribute( 'aria-checked' ) ) !== 'true' ) {
			await monday.click();
		}
		await page.getByLabel( 'Monday start 1' ).selectOption( { label: '10:00 AM' } );
		await page.getByLabel( 'Monday end 1' ).selectOption( { label: '9:00 AM' } );
		await expect( page.getByRole( 'alert' ).filter( { hasText: /later than|after/i } ) ).toBeVisible();
		await save( page ).click();
		await expect( page.getByLabel( 'Monday end 1' ) ).toBeFocused();
		await page.getByLabel( 'Monday end 1' ).selectOption( { label: '4:00 PM' } );

		const copy = page.getByRole( 'button', { name: 'Copy Monday hours' } );
		await copy.click();
		const copyDialog = page.getByRole( 'dialog', { name: 'Copy Monday hours' } );
		await axe( page, '#solo-booking-portal' );
		await copyDialog.getByRole( 'button', { name: 'Copy hours' } ).click();
		await expect( copy ).toBeFocused();
		await expect( page.getByLabel( 'Tuesday start 1' ) ).toHaveValue( '600' );

		await page.getByRole( 'button', { name: 'Time off & custom hours' } ).click();
		await expect( page ).toHaveURL( /#\/settings\/availability\/time-off$/ );
		const add = page.getByRole( 'button', { name: 'Add date' } );
		await add.click();
		const addDialog = page.getByRole( 'dialog', { name: 'Add date' } );
		const tomorrow = new Date( Date.now() + 86_400_000 * 3 ).toISOString().slice( 0, 10 );
		await addDialog.getByLabel( 'Date' ).fill( tomorrow );
		await addDialog.getByLabel( /^Label/ ).fill( label );
		await axe( page, '#solo-booking-portal' );
		await addDialog.getByRole( 'button', { name: 'Add date' } ).click();
		await expect( add ).toBeFocused();
		await expect( page.getByText( label ) ).toBeVisible();
		await expect( page.getByRole( 'status' ).filter( { hasText: 'Unsaved changes' } ) ).toBeVisible();

		await page.getByRole( 'button', { name: 'Client preview' } ).click();
		const preview = page.getByRole( 'dialog', { name: 'Client preview' } );
		await expect( preview ).toContainText( 'Closed' );
		await axe( page, '#solo-booking-portal' );
		await page.keyboard.press( 'Escape' );
		await expect( page.getByRole( 'button', { name: 'Client preview' } ) ).toBeFocused();

		await save( page ).click();
		await saved( page );
		await page.reload();
		await expect( page.getByText( label ) ).toBeVisible();
		expect( JSON.parse( getOption( 'availability' ) ).monday ).toBeTruthy();
		await page.getByRole( 'button', { name: 'Weekly hours' } ).click();
		await expect( page.getByLabel( 'Monday start 1' ) ).toHaveValue( '600' );
	} );

	test( 'a day can be split, end at midnight, and a staged date can be removed before saving', async ( { page } ) => {
		const label = uniqueName( LABEL_PREFIX );
		await open( page, '/availability' );
		const monday = page.getByRole( 'switch', { name: 'Monday' } );
		if ( ( await monday.getAttribute( 'aria-checked' ) ) !== 'true' ) {
			await monday.click();
		}
		await page.getByLabel( 'Monday start 1' ).selectOption( { label: '9:00 AM' } );
		await page.getByLabel( 'Monday end 1' ).selectOption( { label: '12:00 PM' } );
		while ( await page.getByLabel( 'Monday start 2' ).count() === 0 ) {
			await page.getByRole( 'button', { name: 'Add hours on Monday' } ).click();
		}
		await page.getByLabel( 'Monday start 2' ).selectOption( { label: '6:00 PM' } );
		await page.getByLabel( 'Monday end 2' ).selectOption( { label: 'Midnight' } );

		await page.getByRole( 'button', { name: 'Time off & custom hours' } ).click();
		await page.getByRole( 'button', { name: 'Add date' } ).click();
		const addDialog = page.getByRole( 'dialog', { name: 'Add date' } );
		await addDialog.getByLabel( 'Date' ).fill( new Date( Date.now() + 86_400_000 * 6 ).toISOString().slice( 0, 10 ) );
		await addDialog.getByLabel( /^Label/ ).fill( label );
		await addDialog.getByRole( 'button', { name: 'Add date' } ).click();
		await expect( page.getByText( label ) ).toBeVisible();
		await page.getByRole( 'button', { name: `Remove ${ label }` } ).click();
		await expect( page.getByText( label ) ).toHaveCount( 0 );

		let exceptionPosts = 0;
		page.on( 'request', request => {
			if ( EXCEPTIONS_REQUEST.test( request.url() ) && request.method() === 'POST' ) {
				exceptionPosts++;
			}
		} );
		await save( page ).click();
		await saved( page );
		expect( exceptionPosts ).toBe( 0 );
		const stored = JSON.parse( getOption( 'availability' ) ).monday;
		expect( JSON.stringify( stored ) ).toContain( '23:59:59' );

		await page.reload();
		await page.getByRole( 'button', { name: 'Weekly hours' } ).click();
		await expect( page.getByLabel( 'Monday end 2' ) ).toHaveValue( '1440' );
		await expect( page.getByLabel( 'Monday start 2' ) ).toHaveValue( '1080' );
	} );

	test( 'dates that fail to load leave weekly hours usable', async ( { page } ) => {
		await page.route( EXCEPTIONS_REQUEST, route =>
			route.request().method() === 'GET' ? route.fulfill( { status: 500, body: '{}' } ) : route.fallback(),
		);
		await open( page, '/availability/time-off' );
		await expect( page.getByText( "Couldn't load your dates" ) ).toBeVisible();
		await page.getByRole( 'button', { name: 'Weekly hours' } ).click();
		await expect( page.getByRole( 'switch', { name: 'Monday' } ) ).toBeVisible();
	} );

	test( 'a server field error is shown on its field', async ( { page } ) => {
		await open( page, '/booking-form' );
		await page.getByRole( 'button', { name: 'Redirect to a page' } ).click();
		const url = page.getByLabel( 'Redirect URL' );
		await url.fill( `${ new URL( page.url() ).origin }/thanks/` );
		await page.route( OPTIONS_REQUEST, route =>
			route.request().method() === 'POST'
				? route.fulfill( {
						status: 422,
						contentType: 'application/json',
						body: JSON.stringify( { success: false, message: 'Server says no.', errors: { redirect_url: 'Server says no.' } } ),
				  } )
				: route.fallback(),
		);
		await save( page ).click();
		await expect( page.getByRole( 'alert' ).filter( { hasText: 'Server says no.' } ) ).toBeVisible();
		await expect( url ).toHaveAttribute( 'aria-invalid', 'true' );
		await expect( page.getByRole( 'alert' ).filter( { hasText: 'Changes weren’t saved' } ) ).toHaveCount( 0 );
	} );

	test( 'a failed date save keeps the rest of the draft and retrying never adds a date twice', async ( { page } ) => {
		const first = uniqueName( `${ LABEL_PREFIX } a` );
		const second = uniqueName( `${ LABEL_PREFIX } b` );
		await open( page, '/availability/time-off' );
		for ( const [ label, days ] of [ [ first, 4 ], [ second, 5 ] ] as const ) {
			await page.getByRole( 'button', { name: 'Add date' } ).click();
			const dialog = page.getByRole( 'dialog', { name: 'Add date' } );
			await dialog.getByLabel( 'Date' ).fill( new Date( Date.now() + 86_400_000 * days ).toISOString().slice( 0, 10 ) );
			await dialog.getByLabel( /^Label/ ).fill( label );
			await dialog.getByRole( 'button', { name: 'Add date' } ).click();
		}

		let posts = 0;
		await page.route( EXCEPTIONS_REQUEST, async route => {
			if ( route.request().method() !== 'POST' ) {
				return route.fallback();
			}
			posts++;
			return posts === 2 ? route.fulfill( { status: 500, body: '{}' } ) : route.fallback();
		} );
		await save( page ).click();
		const retry = page.getByRole( 'button', { name: 'Try again' } );
		await expect( retry ).toBeFocused();
		await expect( page.getByRole( 'alert' ).filter( { hasText: '1 date change wasn’t saved' } ) ).toBeVisible();
		await axe( page, '#solo-booking' );

		await retry.click();
		await saved( page );
		expect( posts ).toBe( 3 );
		await page.reload();
		await expect( page.getByText( first ) ).toHaveCount( 1 );
		await expect( page.getByText( second ) ).toHaveCount( 1 );
	} );

	test( 'a failed options save offers a retry and keeps the draft', async ( { page } ) => {
		const label = uniqueName( LABEL_PREFIX );
		await open( page, '/availability/time-off' );
		await page.getByRole( 'button', { name: 'Add date' } ).click();
		const addDialog = page.getByRole( 'dialog', { name: 'Add date' } );
		await addDialog.getByLabel( 'Date' ).fill( new Date( Date.now() + 86_400_000 * 7 ).toISOString().slice( 0, 10 ) );
		await addDialog.getByLabel( /^Label/ ).fill( label );
		await addDialog.getByRole( 'button', { name: 'Add date' } ).click();
		await nav( page ).getByRole( 'button', { name: /^Business profile/ } ).click();
		const name = uniqueName( 'Studio' );
		await page.getByLabel( 'Business name' ).fill( name );
		let fail = true;
		let exceptionPosts = 0;
		await page.route( OPTIONS_REQUEST, route =>
			route.request().method() === 'POST' && fail ? route.fulfill( { status: 500, body: '{}' } ) : route.fallback(),
		);
		page.on( 'request', request => {
			if ( EXCEPTIONS_REQUEST.test( request.url() ) && request.method() === 'POST' ) {
				exceptionPosts++;
			}
		} );
		await save( page ).click();
		await expect( page.getByRole( 'alert' ).filter( { hasText: 'Changes weren’t saved' } ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: 'Try again' } ) ).toBeFocused();
		expect( exceptionPosts ).toBe( 0 );
		await expect( page.getByLabel( 'Business name' ) ).toHaveValue( name );
		fail = false;
		await page.getByRole( 'button', { name: 'Try again' } ).click();
		await saved( page );
		expect( getOption( 'business_name' ) ).toBe( name );
		expect( exceptionPosts ).toBe( 1 );
	} );

	test( 'the chosen form design is saved and can be tried before saving', async ( { page } ) => {
		setOption( 'form_design', 'coast' );
		await open( page, '/booking-form' );
		const tempo = page.getByRole( 'button', { name: /Time first/ } );
		await tempo.click();
		await expect( tempo ).toHaveAttribute( 'aria-pressed', 'true' );

		const trial = page.getByRole( 'link', { name: 'Try this design in a new tab' } );
		if ( await trial.count() ) {
			await expect( trial ).toHaveAttribute( 'href', /sb_design_preview=tempo/ );
			await expect( trial ).toHaveAttribute( 'target', '_blank' );
		} else {
			await expect( page.getByText( 'Publish your booking page to try a design.' ) ).toBeVisible();
		}

		await save( page ).click();
		await saved( page );
		expect( getOption( 'form_design' ) ).toBe( 'tempo' );
	} );

	test( 'variables are inserted where the owner was typing in an email template', async ( { page } ) => {
		await open( page, '/templates/reminder' );
		await expect( page.getByLabel( 'Email type' ) ).toHaveValue( 'reminder' );
		const subject = page.getByRole( 'textbox', { name: 'Subject' } );
		await subject.fill( 'See you soon ' );
		await page.getByRole( 'button', { name: 'Customer name' } ).click();
		await expect( subject ).toHaveValue( 'See you soon {customer_name}' );
		await expect( subject ).toBeFocused();

		await page.getByRole( 'button', { name: 'Preview email' } ).click();
		const preview = page.getByRole( 'dialog', { name: 'Email preview' } );
		await expect( preview ).toContainText( 'See you soon Jordan Ellis' );
		await axe( page, '#solo-booking-portal' );
		await page.keyboard.press( 'Escape' );

		await page.getByLabel( 'Email type' ).selectOption( 'cancellation' );
		await expect( page ).toHaveURL( /#\/settings\/templates\/cancellation$/ );
		await page.getByRole( 'button', { name: 'Discard' } ).click();
		await page.getByRole( 'alertdialog' ).getByRole( 'button', { name: 'Discard changes' } ).click();
	} );

	test( 'Stripe keys are saved on their own and never come back to the browser', async ( { page } ) => {
		const secret = `sk_test_${ Date.now() }`;
		await open( page, '/payments' );
		await page.locator( '#setting-card_payments' ).click();
		await page.getByLabel( 'Publishable key' ).fill( 'pk_test_e2e' );
		await page.getByLabel( 'Secret key' ).fill( secret );
		await page.getByRole( 'button', { name: 'Save keys' } ).click();
		await expect( page.getByText( 'Stripe keys saved' ).first() ).toBeVisible();
		await saved( page );

		const body = await page.evaluate( async () => {
			const config = ( window as unknown as { soloBooking: { rest_url: string; nonce: string } } ).soloBooking;
			const response = await fetch( `${ config.rest_url }options`, { headers: { 'X-WP-Nonce': config.nonce } } );
			return response.text();
		} );
		expect( body ).not.toContain( secret );
		const stored = await page.evaluate( () => JSON.stringify( { ...localStorage } ) + JSON.stringify( { ...sessionStorage } ) );
		expect( stored ).not.toContain( secret );
	} );

	test( 'a failed load shows an error that can be retried', async ( { page } ) => {
		let fail = true;
		await page.route( OPTIONS_REQUEST, route =>
			route.request().method() === 'GET' && fail ? route.fulfill( { status: 500, body: '{}' } ) : route.fallback(),
		);
		await page.goto( `${ SETTINGS }/profile` );
		await expect( page.getByText( "Couldn't load your settings" ) ).toBeVisible();
		fail = false;
		await page.getByRole( 'button', { name: 'Try again' } ).click();
		await expect( page.locator( '#sb-settings-heading' ) ).toHaveText( 'Business profile' );
	} );

	test( 'every section has no axe violations', async ( { page } ) => {
		await open( page, '/profile' );
		const sections = [
			[ 'profile', 'Business profile' ],
			[ 'payments', 'Payments' ],
			[ 'availability', 'Availability' ],
			[ 'availability/time-off', 'Availability' ],
			[ 'rules', 'Booking rules' ],
			[ 'booking-form', 'Booking form' ],
			[ 'notifications', 'Notifications' ],
			[ 'templates', 'Email templates' ],
		];
		for ( const [ path, heading ] of sections ) {
			await open( page, `/${ path }` );
			await expect( page.locator( '#sb-settings-heading' ) ).toHaveText( heading );
			await page.waitForLoadState( 'networkidle' );
			await axe( page, '#solo-booking' );
		}
	} );

	test( 'reduced motion turns the section and highlight animations off', async ( { page } ) => {
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await open( page, '/profile' );
		const animation = await page.locator( '.sb-settings-contents' ).evaluate( el => getComputedStyle( el ).animationName );
		expect( animation ).toBe( 'none' );
	} );
} );
