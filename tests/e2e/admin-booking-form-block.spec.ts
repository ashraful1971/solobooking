import AxeBuilder from '@axe-core/playwright';
import type { FrameLocator, Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import { bookingForm, SERVICE_NAME } from './support/booking-form';
import { uniqueName } from './support/run-id';
import { createPage, deletePage, getOption, postContent, setOption } from './support/wp';

const PUBLIC_API = /solo-booking(\/|%2F)v1(\/|%2F)(bookings|all_booking_types|nonce)/;

const newPage = async ( page: Page, title: string ): Promise< FrameLocator > => {
	await page.goto( '/wp-admin/post-new.php?post_type=page' );
	const editor = page.frameLocator( 'iframe[name="editor-canvas"]' );
	const titleField = editor.getByRole( 'textbox', { name: 'Add title' } );
	await expect( titleField ).toBeVisible();

	for ( const name of [ 'Choose a pattern', 'Welcome to the block editor' ] ) {
		const dialog = page.getByRole( 'dialog', { name } );
		await dialog.waitFor( { state: 'visible', timeout: 5_000 } ).catch( () => undefined );
		if ( await dialog.isVisible() ) {
			await dialog.getByRole( 'button', { name: 'Close', exact: true } ).click();
		}
	}

	await titleField.fill( title );
	await titleField.press( 'Enter' );
	await page.keyboard.type( '/booking form' );
	await page.getByRole( 'option', { name: 'Booking form' } ).click();
	return editor;
};

const publish = async ( page: Page ): Promise< number > => {
	await page.getByRole( 'button', { name: 'Publish', exact: true } ).click();
	await page
		.getByRole( 'region', { name: 'Editor publish' } )
		.getByRole( 'button', { name: 'Publish', exact: true } )
		.click();
	await expect( page ).toHaveURL( /post=\d+/ );
	await expect( page.getByTestId( 'snackbar' ).getByText( 'Page published.' ) ).toBeVisible();
	await page.getByRole( 'region', { name: 'Editor publish' } ).getByRole( 'button', { name: 'Close panel' } ).click();
	return Number( new URL( page.url() ).searchParams.get( 'post' ) );
};

test.describe( 'booking form block', () => {
	const pages: number[] = [];
	let design = '';

	test.beforeAll( () => {
		design = getOption( 'form_design' );
	} );

	test.afterEach( () => {
		setOption( 'form_design', design );
		pages.splice( 0 ).forEach( deletePage );
	} );

	test( 'an admin adds the booking form block to a page and a visitor sees the form', async ( { page, customer } ) => {
		setOption( 'form_design', 'coast' );
		const title = uniqueName( 'Booking Form Page' );
		const publicCalls: string[] = [];
		page.on( 'request', request => {
			if ( PUBLIC_API.test( request.url() ) ) {
				publicCalls.push( request.url() );
			}
		} );

		const editor = await newPage( page, title );
		const preview = editor.getByRole( 'region', { name: 'Booking form' } );
		await expect( preview.getByText( 'Clients will see your booking form on the published page.' ) ).toBeVisible();
		await expect( preview.getByText( 'Coast design' ) ).toBeVisible();
		await expect( preview.getByText( 'Site setting' ) ).toBeVisible();
		const settings = preview.getByRole( 'link', { name: 'Open settings' } );
		await expect( settings ).toHaveAttribute( 'href', /page=solo-booking#\/settings\/booking-form$/ );
		await expect( settings ).toHaveAttribute( 'target', '_blank' );

		const postId = await publish( page );
		pages.push( postId );
		expect( postContent( postId ) ).toContain( '<!-- wp:solo-booking/booking-form /-->' );
		expect( publicCalls ).toEqual( [] );

		await customer.goto( `/?p=${ postId }` );
		await expect( customer.getByRole( 'heading', { name: title } ) ).toBeVisible();
		await expect( bookingForm( customer ) ).toHaveAttribute( 'data-design', 'coast' );
		await expect( bookingForm( customer ).locator( '.content' ).getByText( SERVICE_NAME ).first() ).toBeVisible();
	} );

	test( 'a block can pin its own design and go back to the site setting', async ( { page, customer } ) => {
		setOption( 'form_design', 'coast' );
		const editor = await newPage( page, uniqueName( 'Bloom Page' ) );
		const preview = editor.getByRole( 'region', { name: 'Booking form' } );

		const toggle = page.getByRole( 'button', { name: 'Settings', exact: true } );
		if ( ( await toggle.getAttribute( 'aria-pressed' ) ) !== 'true' ) {
			await toggle.click();
		}
		await page.getByRole( 'tab', { name: 'Block' } ).click();
		const settingsPanel = page.getByRole( 'region', { name: 'Editor settings' } );
		const designs = settingsPanel.getByRole( 'radiogroup', { name: 'Form design' } );
		await expect( designs.getByRole( 'radio', { name: 'Use site setting (Coast)' } ) ).toBeChecked();
		await designs.getByRole( 'radio', { name: /^Bloom/ } ).check();
		await expect( preview.getByText( 'Bloom design' ) ).toBeVisible();
		await expect( preview.getByText( 'Set on this block' ) ).toBeVisible();

		const axe = await new AxeBuilder( { page } ).include( '.block-editor-block-inspector' ).analyze();
		expect( axe.violations.map( violation => violation.id ) ).toEqual( [] );

		const postId = await publish( page );
		pages.push( postId );
		expect( postContent( postId ) ).toContain( '<!-- wp:solo-booking/booking-form {"design":"bloom"} /-->' );

		await customer.goto( `/?p=${ postId }` );
		await expect( customer.locator( '#solo-booking' ) ).toHaveAttribute( 'data-design', 'bloom' );
		await expect( bookingForm( customer ).locator( '[data-step-heading]' ) ).toBeVisible();

		await designs.getByRole( 'radio', { name: 'Use site setting (Coast)' } ).check();
		await expect( preview.getByText( 'Coast design' ) ).toBeVisible();
		await page.getByRole( 'button', { name: 'Save', exact: true } ).click();
		await expect( page.getByTestId( 'snackbar' ).getByText( 'Page updated.' ) ).toBeVisible();
		expect( postContent( postId ) ).toContain( '<!-- wp:solo-booking/booking-form /-->' );
	} );

	test( 'the shortcode design wins and the URL never picks one', async ( { customer } ) => {
		setOption( 'form_design', 'coast' );
		const tempo = createPage( uniqueName( 'Tempo Page' ), '[solo-booking design="tempo"]' );
		const plain = createPage( uniqueName( 'Plain Page' ), '[solo-booking design="neon"]' );
		pages.push( tempo, plain );

		await customer.goto( `/?p=${ tempo }` );
		await expect( customer.locator( '#solo-booking' ) ).toHaveAttribute( 'data-design', 'tempo' );

		await customer.goto( `/?p=${ plain }&design=bloom&sb_design_preview=bloom` );
		await expect( customer.locator( '#solo-booking' ) ).toHaveAttribute( 'data-design', 'coast' );
		await expect( bookingForm( customer ).locator( '[data-step-heading]' ) ).toBeVisible();
	} );

	test( 'the preview fits a narrow editor without horizontal scrolling', async ( { page } ) => {
		await page.setViewportSize( { width: 390, height: 844 } );
		const editor = await newPage( page, uniqueName( 'Narrow Page' ) );
		const preview = editor.getByRole( 'region', { name: 'Booking form' } );
		await expect( preview ).toBeVisible();
		const overflow = await preview.evaluate( element => element.scrollWidth - element.clientWidth );
		expect( overflow ).toBeLessThanOrEqual( 0 );
		const docOverflow = await editor
			.locator( 'body' )
			.evaluate( body => body.ownerDocument.documentElement.scrollWidth - body.ownerDocument.documentElement.clientWidth );
		expect( docOverflow ).toBeLessThanOrEqual( 0 );
	} );
} );
