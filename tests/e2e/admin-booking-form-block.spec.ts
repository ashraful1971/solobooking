import { test, expect } from './support/fixtures';
import { SERVICE_NAME } from './support/booking-form';
import { uniqueName } from './support/run-id';
import { deletePage } from './support/wp';

test.describe( 'booking form block', () => {
	let postId: number | undefined;

	test.afterEach( () => {
		if ( postId ) {
			deletePage( postId );
			postId = undefined;
		}
	} );

	test( 'an admin adds the booking form block to a page and a visitor sees the form', async ( { page, customer } ) => {
		const title = uniqueName( 'Booking Form Page' );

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

		await expect( editor.getByText( 'Your booking form shows here on the live page.' ) ).toBeVisible();
		await expect( editor.getByRole( 'link', { name: 'Open settings' } ) ).toBeVisible();

		await page.getByRole( 'button', { name: 'Publish', exact: true } ).click();
		await page
			.getByRole( 'region', { name: 'Editor publish' } )
			.getByRole( 'button', { name: 'Publish', exact: true } )
			.click();
		await expect( page ).toHaveURL( /post=\d+/ );
		postId = Number( new URL( page.url() ).searchParams.get( 'post' ) );
		await expect( page.getByTestId( 'snackbar' ).getByText( 'Page published.' ) ).toBeVisible();

		await customer.goto( `/?p=${ postId }` );
		await expect( customer.getByRole( 'heading', { name: title } ) ).toBeVisible();
		await expect( customer.getByLabel( 'Service' ) ).toBeVisible();
		await expect( customer.getByLabel( 'Service' ) ).toContainText( SERVICE_NAME );
	} );
} );
