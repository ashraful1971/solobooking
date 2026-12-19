import type { Page } from '@playwright/test';

/** A plugin screen and the Coast V8 concept page it implements. */
export interface Pair {
	name: string;
	route: string;
	heading: string;
	concept: string;
	/** Puts both sides into the same state (e.g. a menu or dialog open). */
	plugin?: ( page: Page ) => Promise< void >;
	v8?: ( page: Page ) => Promise< void >;
}

const openPreferences = ( name: string ) => async ( page: Page ) => {
	await page.getByRole( 'button', { name } ).click();
};
const openConceptPreferences = async ( page: Page ) => {
	await page.locator( '.switcher' ).first().click();
};

export const pairs: Pair[] = [
	{ name: 'dashboard', route: '/dashboard', heading: 'Dashboard', concept: 'index.html' },
	{ name: 'bookings', route: '/bookings', heading: 'Bookings', concept: 'bookings.html' },
	{ name: 'clients', route: '/clients', heading: 'Clients', concept: 'clients.html' },
	{ name: 'services', route: '/booking_types', heading: 'Services', concept: 'services.html' },
	{ name: 'payments', route: '/payments', heading: 'Payments', concept: 'payments.html' },
	{ name: 'settings', route: '/settings', heading: 'Settings', concept: 'settings.html' },
	{
		name: 'dashboard-preferences',
		route: '/dashboard',
		heading: 'Dashboard',
		concept: 'index.html',
		plugin: openPreferences( 'Dashboard layout' ),
		v8: openConceptPreferences,
	},
	{
		name: 'clients-preferences',
		route: '/clients',
		heading: 'Clients',
		concept: 'clients.html',
		plugin: openPreferences( 'Page layout' ),
		v8: openConceptPreferences,
	},
	{
		name: 'new-booking-dialog',
		route: '/bookings',
		heading: 'Bookings',
		concept: 'bookings.html',
		plugin: async page => page.getByRole( 'button', { name: 'New Booking' } ).click(),
		v8: async page => page.locator( '[data-do="new"]' ).first().click(),
	},
];

export const viewports = [
	{ width: 1920, height: 972 },
	{ width: 1366, height: 768 },
	{ width: 1024, height: 768 },
	{ width: 820, height: 1180 },
	{ width: 390, height: 844 },
];
