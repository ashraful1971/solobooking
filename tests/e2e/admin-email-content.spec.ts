import { test, expect } from './support/fixtures';
import { uniqueName } from './support/run-id';
import { getOption } from './support/wp';

const CONFIRMATION_DEFAULT_SUBJECT = 'Your booking is confirmed';

test( 'owner customizes the cancellation email, the other emails stay on their defaults, and reset clears it', async ( { page } ) => {
	const subject = uniqueName( 'cancel subject' );
	const message = `Hi {customer_name}, ${ uniqueName( 'cancel message' ) }`;

	const openTemplates = async () => {
		await page.goto( '/wp-admin/admin.php?page=solo-booking#/settings' );
		await page.getByRole( 'navigation', { name: 'Settings sections' } ).getByRole( 'button', { name: /^Email templates/ } ).click();
	};
	const emailType = () => page.getByLabel( 'Email type' );
	const subjectField = () => page.getByRole( 'textbox', { name: 'Subject' } );
	const messageField = () => page.getByRole( 'textbox', { name: 'Message' } );
	const saveAndWait = async () => {
		await page.getByRole( 'button', { name: 'Save changes' } ).click();
		await expect( page.getByRole( 'status' ).filter( { hasText: 'All changes saved' } ) ).toBeVisible();
	};

	await openTemplates();
	await emailType().selectOption( 'cancellation' );
	await subjectField().fill( subject );
	await messageField().fill( message );
	await saveAndWait();

	await page.reload();
	await expect( emailType() ).toHaveValue( 'cancellation' );
	await expect( subjectField() ).toHaveValue( subject );
	await expect( messageField() ).toHaveValue( message );

	await emailType().selectOption( 'confirmation' );
	await expect( subjectField() ).toHaveValue( CONFIRMATION_DEFAULT_SUBJECT );
	expect( getOption( 'email_confirmation_subject' ) ).toBe( '' );

	await emailType().selectOption( 'cancellation' );
	await page.getByRole( 'button', { name: 'Reset to default' } ).click();
	await saveAndWait();
	expect( getOption( 'email_cancellation_subject' ) ).toBe( '' );
	expect( getOption( 'email_cancellation_message' ) ).toBe( '' );

	await page.reload();
	await expect( subjectField() ).not.toHaveValue( subject );
	await expect( page.getByRole( 'button', { name: 'Reset to default' } ) ).toBeDisabled();
} );
