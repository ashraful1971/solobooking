import { test as base, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { clearRateLimits, deleteServices, purgeBookings } from './wp';
import { EMAIL_PREFIX } from './run-id';

const NO_STORAGE = { cookies: [], origins: [] };

/** The booking form lives in a closed shadow root; open it so locators can reach inside. */
async function openShadowRoots( context: BrowserContext ): Promise< void > {
	await context.addInitScript( () => {
		const attachShadow = Element.prototype.attachShadow;
		Element.prototype.attachShadow = function ( init: ShadowRootInit ) {
			return attachShadow.call( this, { ...init, mode: 'open' } );
		};
	} );
}

export async function newCustomerPage(
	browser: Browser,
	options: Parameters< Browser[ 'newContext' ] >[ 0 ] = {},
): Promise< Page > {
	const context = await browser.newContext( { storageState: NO_STORAGE, ...options } );
	await openShadowRoots( context );
	return context.newPage();
}

interface Fixtures {
	customer: Page;
	cleanSlate: void;
}

export const test = base.extend< Fixtures >( {
	customer: async ( { browser }, use ) => {
		const page = await newCustomerPage( browser );
		await use( page );
		await page.context().close();
	},
	cleanSlate: [
		async ( {}, use ) => {
			clearRateLimits();
			await use();
			purgeBookings( EMAIL_PREFIX );
			deleteServices( EMAIL_PREFIX );
		},
		{ auto: true },
	],
} );

export { expect } from '@playwright/test';
