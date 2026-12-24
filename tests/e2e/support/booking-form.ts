import { expect, type Locator, type Page } from '@playwright/test';
import type { Day } from './dates';

export const SERVICE_NAME = 'E2E Consultation';

export type Design = 'coast' | 'bloom' | 'tempo';

/** The visitor form (inside its shadow root, opened for tests by fixtures.ts). */
export const bookingForm = ( page: Page ): Locator => page.locator( '#solo-booking' );

export const stepHeading = ( page: Page ): Locator => bookingForm( page ).getByRole( 'heading', { level: 2 } );

/** Opens the booking page and waits for its first step (services, or the times of a single service). */
export async function openBookingForm( page: Page, path = '/book/' ): Promise< void > {
	await page.goto( path );
	await expect( bookingForm( page ).locator( '.app:not([data-step="loading"])' ) ).toBeVisible();
	await expect( stepHeading( page ) ).toBeVisible();
}

export async function designOf( page: Page ): Promise< Design > {
	return ( await bookingForm( page ).getAttribute( 'data-design' ) ) as Design;
}

export const serviceCard = ( page: Page, name: string ): Locator =>
	bookingForm( page ).locator( 'button.service' ).filter( { hasText: name } );

/** Chooses a service on the menu; a no-op when the form already shows that service's times. */
export async function pickService( page: Page, name = SERVICE_NAME ): Promise< void > {
	const card = serviceCard( page, name );
	if ( await card.isVisible() ) {
		await card.click();
	}
	await expect( bookingForm( page ).locator( '.app[data-step="time"]' ) ).toBeVisible();
}

export const dateButton = ( page: Page, iso: string ): Locator =>
	bookingForm( page ).locator( `.days button[data-date="${ iso }"]` );

/** Moves the calendar to `day` (Later dates) and selects it. */
export async function pickDay( page: Page, day: Day ): Promise< void > {
	const form = bookingForm( page );
	await expect( form.locator( '.days button[data-date]' ).first() ).toBeVisible();
	for ( let i = 0; i < 6 && ! ( await dateButton( page, day.iso ).isVisible() ); i++ ) {
		await form.getByRole( 'button', { name: 'Later dates' } ).click();
	}
	await dateButton( page, day.iso ).click();
	await expect( dateButton( page, day.iso ) ).toHaveAttribute( 'aria-pressed', 'true' );
}

/** The time buttons of the selected date (not the next-day suggestion). */
export function timeButtons( page: Page ): Locator {
	return bookingForm( page ).locator( '.hours > .slots button.time' );
}

/** Chooses a date and its first offered time; resolves to that time's label. */
export async function pickDayAndFirstSlot( page: Page, day: Day ): Promise< string > {
	await pickDay( page, day );
	const first = timeButtons( page ).first();
	await expect( first ).toBeVisible();
	const time = ( await first.innerText() ).trim();
	await first.click();
	await expect( stepHeading( page ) ).toHaveText( 'Your details' );
	return time;
}

export async function fillDetails( page: Page, details: { name: string; phone: string; email: string } ) {
	const form = bookingForm( page );
	await form.getByLabel( 'Full name' ).fill( details.name );
	await form.getByLabel( 'Email' ).fill( details.email );
	await form.getByLabel( 'Phone' ).fill( details.phone );
}

export const submitButton = ( page: Page ): Locator =>
	bookingForm( page ).getByRole( 'button', { name: /^(Confirm booking|Continue to payment)/ } );

export async function submit( page: Page ): Promise< void > {
	await submitButton( page ).click();
}

/** True when the page scrolls sideways. */
export const hasHorizontalScroll = ( page: Page ) =>
	page.evaluate( () => document.documentElement.scrollWidth > document.documentElement.clientWidth );
