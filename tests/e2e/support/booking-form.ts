import { expect, type Page } from '@playwright/test';
import { monthsFromNow, type Day } from './dates';

export const SERVICE_NAME = 'E2E Consultation';

export async function openBookingForm( page: Page ): Promise< void > {
	await page.goto( '/book/' );
	await expect( page.getByLabel( 'Service' ) ).toBeVisible();
}

export async function pickService( page: Page, name = SERVICE_NAME ): Promise< void > {
	await page.getByLabel( 'Service' ).selectOption( { label: name } );
}

export async function pickDay( page: Page, day: Day ): Promise< void > {
	for ( let month = 0; month < monthsFromNow( day ); month++ ) {
		await page.getByRole( 'button', { name: 'Next month' } ).click();
	}
	await page.getByRole( 'button', { name: day.label } ).click();
}

export function timeButtons( page: Page ) {
	return page.getByRole( 'group', { name: /^Time on/ } ).getByRole( 'button' );
}

/** Choose a date and the first offered time; resolves to that time's button text. */
export async function pickDayAndFirstSlot( page: Page, day: Day ): Promise< string > {
	await pickDay( page, day );
	const first = timeButtons( page ).first();
	await expect( first ).toBeVisible();
	const time = ( await first.innerText() ).trim();
	await first.click();
	await expect( first ).toHaveAttribute( 'aria-pressed', 'true' );
	return time;
}

export async function fillDetails( page: Page, details: { name: string; phone: string; email: string } ) {
	await page.getByLabel( 'Name' ).fill( details.name );
	await page.getByLabel( 'Phone' ).fill( details.phone );
	await page.getByLabel( 'Email' ).fill( details.email );
}
