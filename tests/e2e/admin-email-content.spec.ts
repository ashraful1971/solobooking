import { test, expect } from './support/fixtures';
import { uniqueName } from './support/run-id';

const CONFIRMATION_DEFAULT_SUBJECT = 'Your booking is confirmed';

test( 'owner customizes the cancellation email, the other emails stay on their defaults, and reset clears it', async ( { page } ) => {
	const subject = uniqueName( 'cancel subject' );
	const message = `Hi {customer_name}, ${ uniqueName( 'cancel message' ) }`;

	const openNotifications = async () => {
		await page.goto( '/wp-admin/admin.php?page=solo-booking#/settings' );
		await page.getByRole( 'button', { name: 'Notifications', exact: true } ).click();
	};
	const emailType = () => page.getByLabel( 'Email type' );
	const subjectField = () => page.getByRole( 'textbox', { name: 'Subject' } );
	const messageField = () => page.getByRole( 'textbox', { name: 'Message' } );

	await openNotifications();
	await emailType().selectOption( 'cancellation' );
	await subjectField().fill( subject );
	await messageField().fill( message );
	await page.getByRole( 'button', { name: 'Save Changes' } ).click();
	await expect( page.getByText( 'Saved', { exact: true } ) ).toBeVisible();

	await page.reload();
	await openNotifications();
	await emailType().selectOption( 'cancellation' );
	await expect( subjectField() ).toHaveValue( subject );
	await expect( messageField() ).toHaveValue( message );

	await emailType().selectOption( 'confirmation' );
	await expect( subjectField() ).toHaveValue( '' );
	await expect( subjectField() ).toHaveAttribute( 'placeholder', CONFIRMATION_DEFAULT_SUBJECT );
	await expect( messageField() ).toHaveValue( '' );

	await emailType().selectOption( 'cancellation' );
	await page.getByRole( 'button', { name: 'Reset to default' } ).click();
	await page.getByRole( 'button', { name: 'Save Changes' } ).click();
	await expect( page.getByText( 'Saved', { exact: true } ) ).toBeVisible();

	await page.reload();
	await openNotifications();
	await emailType().selectOption( 'cancellation' );
	await expect( subjectField() ).toHaveValue( '' );
	await expect( messageField() ).toHaveValue( '' );
} );
