import type { Page } from '@playwright/test';
import { clearRateLimits, setOption, type SetupState } from '../e2e/support/wp';

/** A plugin screen and the Coast V8 concept page it implements. */
export interface Pair {
	name: string;
	route: string;
	heading: string | RegExp;
	concept: string;
	/** Query string for the concept page (e.g. `?state=loading`). */
	conceptQuery?: string;
	/** Onboarding state the site is put in first. Pairs with one run after every other pair (the V8 seed does not survive them). */
	setup?: SetupState;
	/** A front-end path (the visitor form) instead of an admin route; `heading` is then the form's h2. */
	page?: string;
	/** Runs on the plugin page before it navigates (e.g. to stall or fail a request). */
	before?: ( page: Page ) => Promise< void >;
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

/** Settings sections and dialogs; V8 routes them by hash (settings.js route()). */
function settingsPairs(): Pair[] {
	const section = ( name: string, path: string ): Pair => ( {
		name: `settings-${ name }`,
		route: `/settings/${ path }`,
		heading: 'Settings',
		concept: 'settings.html',
		conceptQuery: `#${ path }`,
	} );
	return [
		section( 'payments', 'payments' ),
		section( 'availability', 'availability' ),
		section( 'time-off', 'availability/time-off' ),
		section( 'rules', 'rules' ),
		section( 'booking-form', 'booking-form' ),
		section( 'notifications', 'notifications' ),
		section( 'templates', 'templates' ),
		{
			...section( 'client-preview', 'availability' ),
			plugin: async page => {
				await page.getByRole( 'button', { name: 'Client preview' } ).click();
				await page.getByRole( 'dialog' ).getByText( /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/ ).first().waitFor();
				await page.waitForLoadState( 'networkidle' );
			},
			v8: async page => page.locator( '[data-do="preview"]' ).click(),
		},
		{
			...section( 'email-preview', 'templates' ),
			plugin: async page => page.getByRole( 'button', { name: 'Preview email' } ).click(),
			v8: async page => page.locator( '[data-do="preview"]' ).click(),
		},
		{
			...section( 'stripe-setup', 'payments' ),
			plugin: async page => {
				await page.getByRole( 'button', { name: /^(Set up Stripe|Manage)$/ } ).click();
				await page.getByRole( 'dialog', { name: /Stripe$/ } ).waitFor();
			},
			v8: async page => page.locator( '[data-do="stripe"]' ).click(),
		},
		{
			...section( 'save-failed', 'profile' ),
			conceptQuery: '?state=save-error#profile',
			plugin: async page => {
				await page.route( /solo-booking(\/|%2F)v1(\/|%2F)options/, route =>
					route.request().method() === 'POST' ? route.fulfill( { status: 500, body: '{}' } ) : route.fallback()
				);
				await page.getByLabel( 'Business name' ).fill( 'Bennett Studio' );
				await page.getByRole( 'button', { name: 'Save changes' } ).click();
				await page.getByRole( 'button', { name: 'Try again' } ).waitFor();
			},
		},
	];
}

const DASHBOARD_REQUEST = /solo-booking(\/|%2F)v1(\/|%2F)dashboard(\?|$)/;
const CLIENTS_REQUEST = /solo-booking(\/|%2F)v1(\/|%2F)clients(\?|&|$)/;

export const pairs: Pair[] = [
	{ name: 'dashboard', route: '/dashboard', heading: /^Good (morning|afternoon|evening)/, concept: 'index.html' },
	{ name: 'bookings', route: '/bookings', heading: 'Bookings', concept: 'bookings.html' },
	{ name: 'clients', route: '/clients', heading: 'Clients', concept: 'clients.html' },
	{ name: 'services', route: '/booking_types', heading: 'Services', concept: 'services.html' },
	{ name: 'payments', route: '/payments', heading: 'Payments', concept: 'payments.html' },
	{ name: 'settings', route: '/settings', heading: 'Settings', concept: 'settings.html' },
	{
		name: 'payments-bar-filter',
		route: '/payments',
		heading: 'Payments',
		concept: 'payments.html',
		plugin: async page => page.locator( '.sb-pay-bar' ).nth( 12 ).click(),
		v8: async page => page.locator( '#receipt-chart [data-bucket]' ).nth( 12 ).click(),
	},
	{
		name: 'payments-details-paid',
		route: '/payments',
		heading: 'Payments',
		concept: 'payments.html',
		plugin: async page => {
			await page.locator( '.sb-pay-row' ).first().click();
			await page.getByRole( 'dialog', { name: 'Payment details' } ).waitFor();
		},
		v8: async page => page.locator( '#payments [data-payment]' ).first().click(),
	},
	{
		name: 'payments-details-cash',
		route: '/payments',
		heading: 'Payments',
		concept: 'payments.html',
		plugin: async page => {
			await page.locator( '.sb-pay-cash [data-payment]' ).first().click();
			await page.getByRole( 'dialog', { name: 'Payment details' } ).waitFor();
		},
		v8: async page => page.locator( '#cash-list [data-payment]' ).first().click(),
	},
	{
		name: 'payments-mark-paid',
		route: '/payments',
		heading: 'Payments',
		concept: 'payments.html',
		plugin: async page => {
			await page.locator( '.sb-pay-cash [data-payment]' ).first().click();
			await page.getByRole( 'dialog' ).getByRole( 'button', { name: 'Mark as paid' } ).click();
			await page.getByRole( 'dialog', { name: 'Record cash payment?' } ).waitFor();
		},
		v8: async page => {
			await page.locator( '#cash-list [data-payment]' ).first().click();
			await page.locator( '#modal [data-do="collect"]' ).click();
		},
	},
	{
		name: 'payments-period-menu',
		route: '/payments',
		heading: 'Payments',
		concept: 'payments.html',
		plugin: async page => page.getByRole( 'button', { name: 'Last 30 days' } ).click(),
		v8: async page => page.locator( '#period-choice' ).click(),
	},
	{
		name: 'payments-custom-dates',
		route: '/payments',
		heading: 'Payments',
		concept: 'payments.html',
		plugin: async page => {
			await page.getByRole( 'button', { name: 'Last 30 days' } ).click();
			await page.getByRole( 'menuitem', { name: 'Custom dates' } ).click();
			await page.getByRole( 'dialog', { name: 'Custom dates' } ).waitFor();
		},
		v8: async page => {
			await page.locator( '#period-choice' ).click();
			await page.locator( '#period-menu [data-period="custom"]' ).click();
		},
	},
	{
		name: 'payments-load-error',
		route: '/payments',
		heading: 'Payments',
		concept: 'payments.html',
		before: async page => {
			await page.route( /solo-booking(\/|%2F)v1(\/|%2F)payments(\?|&|$)/, route =>
				route.fulfill( { status: 500, contentType: 'application/json', body: '{"message":"Server error"}' } )
			);
		},
		plugin: async page => page.getByText( "We couldn't load payments" ).waitFor(),
	},
	{
		name: 'dashboard-preferences',
		route: '/dashboard',
		heading: /^Good (morning|afternoon|evening)/,
		concept: 'index.html',
		plugin: openPreferences( 'Dashboard layout' ),
		v8: openConceptPreferences,
	},
	{
		name: 'dashboard-day-preview',
		route: '/dashboard',
		heading: /^Good (morning|afternoon|evening)/,
		concept: 'index.html',
		plugin: async page => page.getByRole( 'button', { name: /Play my day|Preview my day/ } ).click(),
		v8: async page => page.locator( '#play-day' ).click(),
	},
	{
		name: 'dashboard-range-month',
		route: '/dashboard',
		heading: /^Good (morning|afternoon|evening)/,
		concept: 'index.html',
		plugin: async page => {
			await page.getByRole( 'button', { name: /Statistics range/ } ).click();
			await page.getByRole( 'menuitem', { name: 'This month' } ).click();
		},
		v8: async page => {
			await page.locator( '#week-title' ).click();
			await page.locator( '[data-do="period-month"]' ).click();
		},
	},
	{
		name: 'dashboard-loading',
		route: '/dashboard',
		heading: 'Dashboard',
		concept: 'index.html',
		conceptQuery: '?state=loading',
		before: async page => {
			await page.route( DASHBOARD_REQUEST, () => undefined );
		},
	},
	{
		name: 'dashboard-error',
		route: '/dashboard',
		heading: 'Dashboard',
		concept: 'index.html',
		conceptQuery: '?state=error',
		before: async page => {
			await page.route( DASHBOARD_REQUEST, route =>
				route.fulfill( { status: 500, contentType: 'application/json', body: '{"message":"Server error"}' } )
			);
		},
		plugin: async page => {
			await page.getByText( "We couldn't load your dashboard" ).waitFor();
		},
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
		name: 'clients-history',
		route: '/clients',
		heading: 'Clients',
		concept: 'clients.html',
		plugin: async page => {
			await page.getByRole( 'button', { name: 'View all' } ).click();
			await page.getByRole( 'dialog', { name: 'Booking history' } ).waitFor();
		},
		v8: async page => page.locator( '[data-do="history"]' ).click(),
	},
	{
		name: 'clients-rebooking',
		route: '/clients',
		heading: 'Clients',
		concept: 'clients.html',
		plugin: async page => {
			await page.locator( '.sb-cl-recent' ).waitFor();
			await page.getByRole( 'button', { name: 'Book again' } ).click();
			await page.getByRole( 'dialog', { name: 'New booking' } ).getByLabel( 'Client name' ).waitFor();
		},
		v8: async page => page.locator( '[data-do="rebook"]' ).click(),
	},
	{
		name: 'clients-no-match',
		route: '/clients',
		heading: 'Clients',
		concept: 'clients.html',
		plugin: async page => {
			await page.getByRole( 'searchbox', { name: 'Search by name, email or phone' } ).fill( 'zzzz' );
			await page.getByText( 'No matching clients' ).waitFor();
		},
		v8: async page => page.locator( '#query' ).fill( 'zzzz' ),
	},
	{
		name: 'clients-loading',
		route: '/clients',
		heading: 'Clients',
		concept: 'clients.html',
		conceptQuery: '?state=loading',
		before: async page => {
			await page.route( CLIENTS_REQUEST, () => undefined );
		},
	},
	{
		name: 'clients-error',
		route: '/clients',
		heading: 'Clients',
		concept: 'clients.html',
		conceptQuery: '?state=error',
		before: async page => {
			await page.route( CLIENTS_REQUEST, route =>
				route.fulfill( { status: 500, contentType: 'application/json', body: '{"message":"Server error"}' } )
			);
		},
		plugin: async page => {
			await page.getByText( "Couldn't load clients" ).waitFor();
		},
	},
	{
		name: 'services-new-dialog',
		route: '/booking_types',
		heading: 'Services',
		concept: 'services.html',
		plugin: async page => page.getByRole( 'button', { name: 'New service' } ).first().click(),
		v8: async page => page.locator( '[data-do="create"]' ).click(),
	},
	{
		name: 'services-edit-dialog',
		route: '/booking_types',
		heading: 'Services',
		concept: 'services.html',
		plugin: async page => page.getByRole( 'button', { name: 'Edit service' } ).click(),
		v8: async page => page.locator( '[data-do="edit"]' ).click(),
	},
	{
		name: 'services-client-preview',
		route: '/booking_types',
		heading: 'Services',
		concept: 'services.html',
		plugin: async page => page.getByRole( 'button', { name: 'Client preview' } ).click(),
		v8: async page => page.locator( '[data-do="preview"]' ).click(),
	},
	{
		name: 'new-booking-dialog',
		route: '/bookings',
		heading: 'Bookings',
		concept: 'bookings.html',
		plugin: async page => page.getByRole( 'button', { name: 'New booking', exact: true } ).first().click(),
		v8: async page => page.locator( '[data-do="new"]' ).first().click(),
	},
	{
		name: 'bookings-details',
		route: '/bookings',
		heading: 'Bookings',
		concept: 'bookings.html',
		plugin: async page => {
			await page.locator( '[data-booking]' ).first().click();
			await page.getByRole( 'dialog', { name: 'Booking details' } ).getByRole( 'button', { name: 'Edit booking' } ).waitFor();
		},
		v8: async page => page.locator( '#itinerary [data-booking]' ).first().click(),
	},
	{
		name: 'bookings-edit',
		route: '/bookings',
		heading: 'Bookings',
		concept: 'bookings.html',
		plugin: async page => {
			await page.locator( '[data-booking]' ).first().click();
			await page.getByRole( 'button', { name: 'Edit booking' } ).click();
			await page.getByRole( 'button', { name: 'Save changes' } ).waitFor();
		},
		v8: async page => {
			await page.locator( '#itinerary [data-booking]' ).first().click();
			await page.locator( '#modal [data-op="edit"]' ).click();
		},
	},
	{
		name: 'bookings-slot-conflict',
		route: '/bookings',
		heading: 'Bookings',
		concept: 'bookings.html',
		conceptQuery: '?state=slot-taken',
		before: async page => {
			await page.route( /solo-booking(\/|%2F)v1(\/|%2F)bookings(\?|&|$)/, route =>
				route.request().method() === 'POST'
					? route.fulfill( {
							status: 409,
							contentType: 'application/json',
							body: JSON.stringify( { success: false, code: 'slot_unavailable', message: 'This time slot is already booked.' } ),
					  } )
					: route.fallback()
			);
		},
		plugin: async page => {
			await page.getByRole( 'button', { name: 'New booking', exact: true } ).first().click();
			const dialog = page.getByRole( 'dialog', { name: 'New booking' } );
			await dialog.getByRole( 'region', { name: 'Available times' } ).getByRole( 'button' ).first().click();
			await dialog.getByLabel( 'Client name' ).fill( 'Sam Rivera' );
			await dialog.getByLabel( 'Email', { exact: true } ).fill( 'sam@example.com' );
			await dialog.getByLabel( 'Phone' ).fill( '+1 202 555 0140' );
			await dialog.getByRole( 'button', { name: 'Add booking' } ).click();
			await dialog.getByRole( 'alert' ).first().waitFor();
		},
	},
	{
		name: 'bookings-cash-confirm',
		route: '/bookings',
		heading: 'Bookings',
		concept: 'bookings.html',
		plugin: async page => {
			const rows = page.locator( '[data-booking]' );
			for ( let i = 0; i < ( await rows.count() ); i++ ) {
				await rows.nth( i ).click();
				const pay = page.getByRole( 'dialog' ).getByRole( 'button', { name: 'Mark as paid' } );
				await page.getByRole( 'dialog' ).getByRole( 'button', { name: 'Edit booking' } ).waitFor().catch( () => undefined );
				if ( await pay.count() ) {
					await pay.click();
					await page.getByRole( 'dialog', { name: 'Record cash payment?' } ).waitFor();
					return;
				}
				await page.keyboard.press( 'Escape' );
			}
		},
		v8: async page => {
			const rows = page.locator( '#itinerary [data-booking]' );
			for ( let i = 0; i < ( await rows.count() ); i++ ) {
				await rows.nth( i ).click();
				const pay = page.locator( '#modal [data-op="paid"]' );
				if ( await pay.count() ) {
					await pay.click();
					return;
				}
				await page.keyboard.press( 'Escape' );
			}
		},
	},
	{
		name: 'bookings-filters',
		route: '/bookings',
		heading: 'Bookings',
		concept: 'bookings.html',
		plugin: async page => page.getByRole( 'button', { name: 'Filter bookings' } ).click(),
		v8: async page => page.locator( '[data-do="filters"]' ).click(),
	},
	...settingsPairs(),
];

const WELCOME = /^(Welcome|Good (morning|afternoon|evening))/;

export const onboardingPairs: Pair[] = [
	...( [ 'start', 'blocked', 'ready', 'empty', 'quiet' ] as const ).map( state => ( {
		name: `onboarding-${ state }`,
		route: '/dashboard',
		heading: WELCOME,
		concept: 'index.html',
		conceptQuery: `?demo=${ state }`,
		setup: state,
	} ) ),
	{
		name: 'onboarding-publish-confirm',
		route: '/dashboard',
		heading: WELCOME,
		concept: 'index.html',
		conceptQuery: '?demo=ready',
		setup: 'ready',
		plugin: async page => page.getByRole( 'region' ).getByRole( 'button', { name: 'Review page' } ).click(),
		v8: async page => page.locator( '[data-admin="publish"]' ).first().click(),
	},
	{
		name: 'onboarding-created',
		route: '/dashboard',
		heading: WELCOME,
		concept: 'index.html',
		conceptQuery: '?demo=ready',
		setup: 'ready',
		plugin: async page => {
			await page.getByRole( 'region' ).getByRole( 'button', { name: 'Review page' } ).click();
			await page.getByRole( 'button', { name: 'Create page' } ).click();
			await page.getByRole( 'dialog', { name: /Booking page (created|found)/ } ).waitFor();
		},
		v8: async page => {
			await page.locator( '[data-admin="publish"]' ).first().click();
			await page.locator( '[data-admin="confirm-page"]' ).click();
		},
	},
	{
		name: 'onboarding-page-manager',
		route: '/dashboard',
		heading: WELCOME,
		concept: 'index.html',
		conceptQuery: '?demo=quiet',
		setup: 'quiet',
		plugin: async page => page.getByRole( 'button', { name: 'Booking page options' } ).click(),
		v8: async page => page.locator( '[data-admin="page"]' ).first().click(),
	},
];

export const emptyServicesPair: Pair = {
	name: 'services-empty',
	route: '/booking_types',
	heading: 'Services',
	concept: 'services.html',
	conceptQuery: '?demo=blank',
	before: async page => {
		await page.route( /solo-booking(\/|%2F)v1(\/|%2F)booking_types(\?|$)/, route =>
			route.fulfill( {
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify( {
					success: true,
					data: {
						results: [],
						total: 0,
						page: 1,
						limit: 10,
						counts: { all: 0, active: 0, hidden: 0 },
						context: { default_buffer: 0, owner_name: '' },
					},
				} ),
			} )
		);
	},
};

export const emptyClientsPair: Pair = {
	name: 'clients-empty',
	route: '/clients',
	heading: 'Clients',
	concept: 'clients.html',
	conceptQuery: '?demo=blank',
	before: async page => {
		await page.route( CLIENTS_REQUEST, route =>
			route.fulfill( {
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify( {
					success: true,
					data: {
						results: [],
						total: 0,
						limit: 7,
						count: 0,
						current_page: 1,
						has_more: false,
						meta: { clients: 0, returning: 0, today: new Date().toISOString().slice( 0, 10 ) },
					},
				} ),
			} )
		);
	},
};

export const emptyBookingsPair: Pair = {
	name: 'bookings-empty',
	route: '/bookings',
	heading: 'Bookings',
	concept: 'bookings.html',
	conceptQuery: '?demo=blank',
	before: async page => {
		await page.route( /solo-booking(\/|%2F)v1(\/|%2F)bookings(\?|&|$)/, route =>
			route.fulfill( {
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify( {
					success: true,
					data: {
						results: [],
						total: 0,
						limit: 6,
						count: 0,
						current_page: 1,
						today: new Date().toISOString().slice( 0, 10 ),
						summary: { upcoming: 0, today: 0, pending: 0, all: 0 },
					},
				} ),
			} )
		);
	},
};

/** The visitor form per design (booking.html?style=…), on the V8 seed's booking page. */
export const visitorPairs: Pair[] = ( [ 'coast', 'bloom', 'tempo' ] as const ).flatMap( ( design ): Pair[] => {
	const base: Pair = {
		name: `visitor-${ design }`,
		route: '',
		page: '/book/',
		heading: /.+/,
		concept: 'booking.html',
		conceptQuery: `?style=${ design }`,
		before: async () => {
			// Every shot loads months of slots; the per-IP slot rate limit would trip mid-run.
			clearRateLimits();
			setOption( 'form_design', design );
		},
	};
	return [
		base,
		{
			...base,
			name: `visitor-${ design }-details`,
			conceptQuery: `?style=${ design }&scene=details`,
			plugin: async page => {
				const form = page.locator( '#solo-booking' );
				const service = form.locator( 'button.service' ).first();
				if ( await service.isVisible() ) {
					await service.click();
				}
				await form.locator( '.days button[data-date]:not([disabled])' ).first().click( { timeout: 15_000 } );
				await form.locator( '.hours > .slots button.time' ).first().click( { timeout: 15_000 } );
				await form.getByLabel( 'Full name' ).waitFor( { timeout: 15_000 } );
			},
		},
	];
} );

export const viewports = [
	{ width: 1920, height: 972 },
	{ width: 1366, height: 768 },
	{ width: 1024, height: 768 },
	{ width: 820, height: 1180 },
	{ width: 390, height: 844 },
];
