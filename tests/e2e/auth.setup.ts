import { test as setup, expect } from '@playwright/test';
import { resetData } from './support/wp';

setup( 'log in as the site owner and reset plugin data', async ( { page } ) => {
	resetData( 'fixture' );

	await page.goto( '/wp-login.php' );
	await page.locator( '#user_login' ).fill( process.env.E2E_ADMIN_USER ?? 'admin' );
	await page.locator( '#user_pass' ).fill( process.env.E2E_ADMIN_PASS ?? 'admin' );
	await page.locator( '#wp-submit' ).click();
	await expect( page.locator( '#wpadminbar' ) ).toBeVisible();

	await page.context().storageState( { path: process.env.E2E_AUTH_FILE ?? 'tests/e2e/.auth/admin.json' } );
} );
