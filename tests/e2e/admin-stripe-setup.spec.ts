import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import { openBookingForm } from './support/booking-form';
import { toDetails } from './support/visitor';
import { getOption, setOption } from './support/wp';

const PAYMENTS = '/wp-admin/admin.php?page=solo-booking#/settings/payments';
const CHECK_REQUEST = /solo-booking(\/|%2F)v1(\/|%2F)stripe(\/|%2F)check/;
const KEYS = [ 'stripe_publishable_key', 'stripe_secret_key', 'stripe_webhook_secret' ];
const CARD_LABEL = 'Pay by card';

const row = ( page: Page ) => page.locator( '.sb-settings-card-row' );
const dialog = ( page: Page ) => page.getByRole( 'dialog', { name: /(Set up|Manage) Stripe/ } );

const axe = async ( page: Page ) => {
	await page.evaluate( () => Promise.all( document.getAnimations().map( animation => animation.finished.catch( () => undefined ) ) ) );
	const results = await new AxeBuilder( { page } ).include( '#solo-booking-portal' ).analyze();
	expect( results.violations.map( v => `${ v.id }: ${ v.nodes.map( n => n.target.join( ' ' ) ).join( ', ' ) }` ) ).toEqual( [] );
};

const openPayments = async ( page: Page ) => {
	await page.goto( PAYMENTS );
	await expect( page.locator( '#sb-settings-heading' ) ).toHaveText( 'Payments' );
};

test.describe( 'Stripe setup', () => {
	const original: Record< string, string > = {};

	test.beforeAll( () => {
		for ( const key of [ ...KEYS, 'accept_cash' ] ) {
			original[ key ] = getOption( key );
		}
	} );

	test.beforeEach( () => {
		KEYS.forEach( key => setOption( key, '' ) );
		setOption( 'accept_cash', '1' );
	} );

	test.afterEach( () => {
		for ( const [ key, value ] of Object.entries( original ) ) {
			setOption( key, value );
		}
	} );

	test( 'an owner connects Stripe, keeps secrets write-only, and disconnects', async ( { page, customer } ) => {
		const secret = `sk_test_${ Date.now() }Secret`;
		const webhook = `whsec_${ Date.now() }Hook`;
		await openPayments( page );
		await expect( row( page ) ).toContainText( 'Not connected' );

		const opener = page.getByRole( 'button', { name: 'Set up Stripe' } );
		await opener.click();
		const setup = dialog( page );
		await expect( setup ).toBeVisible();
		await expect( setup.getByLabel( 'Publishable key' ) ).toBeFocused();
		await expect( setup.getByRole( 'textbox', { name: 'Webhook address' } ) ).toHaveValue( /\/solo-booking\/v1\/stripe\/webhook$/ );
		await expect( setup.getByText( 'payment_intent.succeeded' ) ).toBeVisible();
		await expect( setup.getByText( 'charge.refunded' ) ).toBeVisible();
		await expect( setup.getByText( 'charge.dispute.created' ) ).toBeVisible();
		await axe( page );

		await page.keyboard.press( 'Escape' );
		await expect( setup ).toBeHidden();
		await expect( opener ).toBeFocused();

		await opener.click();
		await setup.getByLabel( 'Publishable key' ).fill( secret );
		await setup.getByLabel( 'Secret key', { exact: true } ).fill( secret );
		await setup.getByLabel( 'Webhook signing secret' ).fill( webhook );
		await setup.getByRole( 'button', { name: 'Save keys' } ).click();
		await expect( setup.getByText( 'This is a secret, not a publishable key.' ) ).toBeVisible();
		await expect( setup.getByLabel( 'Publishable key' ) ).toHaveAttribute( 'aria-invalid', 'true' );
		await expect( setup.getByLabel( 'Publishable key' ) ).toBeFocused();
		await axe( page );
		expect( getOption( 'stripe_secret_key' ) ).toBe( '' );

		await setup.getByLabel( 'Publishable key' ).fill( 'pk_test_e2eKey' );
		await setup.getByRole( 'button', { name: 'Save keys' } ).click();
		await expect( page.getByText( 'Stripe keys saved' ).first() ).toBeVisible();
		await expect( setup ).toBeHidden();
		await expect( row( page ) ).toContainText( 'Connected' );
		await expect( row( page ) ).toContainText( 'Test mode' );
		expect( getOption( 'stripe_secret_key' ) ).toBe( secret );

		const leaks = await page.evaluate(
			() => JSON.stringify( { ...localStorage } ) + JSON.stringify( { ...sessionStorage } ) + location.href,
		);
		expect( leaks ).not.toContain( secret );
		expect( leaks ).not.toContain( webhook );

		await page.getByRole( 'button', { name: 'Manage' } ).click();
		await expect( dialog( page ) ).toHaveAccessibleName( 'Manage Stripe' );
		for ( const label of [ 'Secret key', 'Webhook signing secret' ] ) {
			const input = dialog( page ).getByLabel( label, { exact: true } );
			await expect( input ).toHaveValue( '' );
			await expect( input ).toHaveAttribute( 'placeholder', 'Saved — leave blank to keep' );
			await expect( input ).toHaveAttribute( 'type', 'password' );
		}
		await expect( dialog( page ).getByRole( 'button', { name: 'Save keys' } ) ).toBeDisabled();
		await dialog( page ).getByLabel( 'Publishable key' ).fill( 'pk_test_e2eOther' );
		await dialog( page ).getByRole( 'button', { name: 'Save keys' } ).click();
		await expect( dialog( page ) ).toBeHidden();
		expect( getOption( 'stripe_secret_key' ) ).toBe( secret );
		expect( getOption( 'stripe_publishable_key' ) ).toBe( 'pk_test_e2eOther' );

		// Payment methods are offered on the details step.
		await openBookingForm( customer );
		await toDetails( customer );
		await expect( customer.getByText( CARD_LABEL ) ).toBeVisible();

		await page.getByRole( 'button', { name: 'Manage' } ).click();
		await dialog( page ).getByRole( 'button', { name: 'Disconnect Stripe' } ).click();
		const confirm = page.getByRole( 'alertdialog', { name: 'Disconnect Stripe?' } );
		await expect( confirm ).toBeVisible();
		await confirm.getByRole( 'button', { name: 'Disconnect' } ).click();
		await expect( page.getByText( 'Stripe disconnected' ).first() ).toBeVisible();
		await expect( dialog( page ) ).toBeHidden();
		await expect( row( page ) ).toContainText( 'Not connected' );
		await expect( page.getByRole( 'button', { name: 'Set up Stripe' } ) ).toBeFocused();
		expect( getOption( 'stripe_secret_key' ) ).toBe( '' );

		await openBookingForm( customer );
		await toDetails( customer );
		await expect( customer.getByText( CARD_LABEL ) ).toHaveCount( 0 );
	} );

	test( 'check connection shows each result in a live region', async ( { page } ) => {
		setOption( 'stripe_publishable_key', 'pk_test_e2eKey' );
		setOption( 'stripe_secret_key', 'sk_test_e2eKey' );
		const answers = [
			{ status: 200, body: { success: true, data: { ok: true, mode: 'test', error: null, message: 'Connected to Stripe in test mode. Your secret key works.', warning: 'This site’s webhook endpoint is disabled in Stripe. Enable it there.' } } },
			{ status: 200, body: { success: true, data: { ok: false, mode: null, error: 'invalid_key', message: 'Stripe rejected the saved secret key. Check it in your Stripe dashboard and save it again.' } } },
			{ status: 429, body: { code: 'too_many_requests', message: 'Too many checks. Wait a minute and try again.', data: { status: 429 } } },
		];
		await page.route( CHECK_REQUEST, route => {
			const answer = answers.shift()!;
			return route.fulfill( { status: answer.status, contentType: 'application/json', body: JSON.stringify( answer.body ) } );
		} );

		await openPayments( page );
		await expect( row( page ) ).toContainText( 'Incomplete' );
		await expect( row( page ) ).toContainText( 'Still missing: Webhook signing secret.' );
		await page.getByRole( 'button', { name: 'Set up Stripe' } ).click();
		const setup = dialog( page );
		const check = setup.getByRole( 'button', { name: 'Check connection' } );

		await check.click();
		await expect( setup.getByRole( 'status' ).filter( { hasText: 'Connected to Stripe in test mode.' } ) ).toBeVisible();
		await expect( setup.getByRole( 'status' ).filter( { hasText: 'webhook endpoint is disabled' } ) ).toBeVisible();
		await axe( page );

		await check.click();
		await expect( setup.getByRole( 'alert' ).filter( { hasText: 'Stripe rejected the saved secret key.' } ) ).toBeVisible();
		await axe( page );

		await check.click();
		await expect( setup.getByRole( 'alert' ).filter( { hasText: 'Too many checks.' } ) ).toBeVisible();
		// Inline only: no global toast repeats the error.
		await expect( page.getByText( 'Too many checks.' ) ).toHaveCount( 1 );
	} );

	test( 'keys from different modes need attention and turn card payments off', async ( { page, customer } ) => {
		setOption( 'stripe_publishable_key', 'pk_live_e2eKey' );
		setOption( 'stripe_secret_key', 'sk_test_e2eKey' );
		setOption( 'stripe_webhook_secret', 'whsec_e2eHook' );
		const MISMATCH = 'Your publishable and secret keys come from different modes';

		await openPayments( page );
		await expect( row( page ) ).toContainText( 'Needs attention' );
		await expect( row( page ) ).not.toContainText( /\bConnected\b/ );
		await expect( row( page ).getByText( MISMATCH ) ).toBeVisible();
		await page.getByRole( 'button', { name: 'Manage' } ).click();
		await expect( dialog( page ).getByText( MISMATCH ) ).toBeVisible();
		await axe( page );

		await openBookingForm( customer );
		await toDetails( customer );
		await expect( customer.getByText( CARD_LABEL ) ).toHaveCount( 0 );
	} );

	test( 'the dialog fits a phone and honours reduced motion', async ( { page } ) => {
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await page.setViewportSize( { width: 390, height: 844 } );
		await openPayments( page );
		await page.getByRole( 'button', { name: 'Set up Stripe' } ).click();
		const setup = dialog( page );
		await expect( setup ).toBeVisible();

		const box = ( await setup.boundingBox() )!;
		expect( box.x ).toBeGreaterThanOrEqual( 8 );
		expect( box.x + box.width ).toBeLessThanOrEqual( 390 - 8 );
		const overflow = await setup.evaluate( element => element.scrollWidth - element.clientWidth );
		expect( overflow ).toBeLessThanOrEqual( 0 );
		const save = ( await setup.getByRole( 'button', { name: 'Save keys' } ).boundingBox() )!;
		const cancel = ( await setup.getByRole( 'button', { name: 'Cancel' } ).boundingBox() )!;
		expect( Math.abs( save.width - cancel.width ) ).toBeLessThan( 2 );
		const animation = await setup.evaluate( element => getComputedStyle( element ).animationName );
		expect( [ 'none', '' ] ).toContain( animation );
	} );
} );
