import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { dayAhead } from './support/dates';
import { EMAIL_PREFIX, runId, uniqueEmail } from './support/run-id';
import { purgeBookings, seedBooking } from './support/wp';

const BOOKINGS_URL = '/wp-admin/admin.php?page=solo-booking#/bookings';
const HEADER = [
	'Booking ID',
	'Service',
	'Customer',
	'Email',
	'Phone',
	'Date',
	'Start',
	'End',
	'Timezone',
	'Status',
	'Currency',
	'Price',
	'Paid',
	'Payment method',
	'Payment status',
	'Notes',
	'Answers',
	'Booked at (UTC)',
];

function parseCsv( text: string ): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let cell = '';
	let quoted = false;
	for ( let i = 0; i < text.length; i++ ) {
		const ch = text[ i ];
		if ( quoted ) {
			if ( ch === '"' && text[ i + 1 ] === '"' ) {
				cell += '"';
				i++;
			} else if ( ch === '"' ) {
				quoted = false;
			} else {
				cell += ch;
			}
		} else if ( ch === '"' ) {
			quoted = true;
		} else if ( ch === ',' ) {
			row.push( cell );
			cell = '';
		} else if ( ch === '\n' ) {
			row.push( cell );
			rows.push( row );
			row = [];
			cell = '';
		} else if ( ch !== '\r' ) {
			cell += ch;
		}
	}
	if ( cell !== '' || row.length > 0 ) {
		row.push( cell );
		rows.push( row );
	}
	return rows;
}

async function exportCsv( page: Page ) {
	const downloadPromise = page.waitForEvent( 'download' );
	await page.getByRole( 'button', { name: 'Export CSV' } ).click();
	const download = await downloadPromise;
	const raw = readFileSync( ( await download.path() ) as string, 'utf8' );
	expect( raw.startsWith( '﻿' ) ).toBe( true );
	const rows = parseCsv( raw.replace( /^﻿/, '' ) );
	const emails = rows.slice( 1 ).map( ( row ) => row[ rows[ 0 ].indexOf( 'Email' ) ] );
	return { filename: download.suggestedFilename(), header: rows[ 0 ], emails };
}

test.describe( 'bookings export', () => {
	test.afterAll( () => {
		purgeBookings( EMAIL_PREFIX );
	} );

	test( 'Export CSV downloads every booking matching the view and search, in list order, across pages', async ( { page } ) => {
		const emails = Array.from( { length: 8 }, ( _, i ) => uniqueEmail( `export-${ i }` ) );
		emails.forEach( ( email, i ) => seedBooking( email, dayAhead( 2 + i ).iso, '09:00' ) );
		const other = uniqueEmail( 'other' );
		seedBooking( other, dayAhead( 3 ).iso, '11:00' );

		await page.goto( BOOKINGS_URL );
		await page.getByLabel( 'Search bookings' ).fill( `${ runId }-export` );
		await expect( page.getByRole( 'status' ).filter( { hasText: '1–6 of 8 bookings' } ) ).toBeVisible();

		const filtered = await exportCsv( page );
		expect( filtered.filename ).toMatch( /^solo-booking-bookings-\d{4}-\d{2}-\d{2}\.csv$/ );
		expect( filtered.header ).toEqual( HEADER );
		expect( filtered.emails ).toEqual( emails );
		await expect( page.getByText( 'Exported 8 bookings' ).first() ).toBeVisible();

		await page.getByRole( 'group', { name: 'Booking views' } ).getByRole( 'button', { name: 'Past' } ).click();
		await expect( page.getByText( 'No matching bookings' ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: 'Export CSV' } ) ).toBeDisabled();

		await page.getByRole( 'group', { name: 'Booking views' } ).getByRole( 'button', { name: 'Upcoming' } ).click();
		await page.getByLabel( 'Search bookings' ).fill( '' );
		await expect( page.getByRole( 'status' ).filter( { hasText: /1–6 of (9|[1-9]\d+) bookings/ } ) ).toBeVisible();
		const all = await exportCsv( page );
		expect( all.emails ).toEqual( expect.arrayContaining( [ ...emails, other ] ) );
	} );

	test( 'Export right after typing a search exports what was typed', async ( { page } ) => {
		const wanted = uniqueEmail( 'quick-wanted' );
		seedBooking( wanted, dayAhead( 4 ).iso, '09:00' );
		seedBooking( uniqueEmail( 'quick-other' ), dayAhead( 4 ).iso, '10:00' );

		await page.goto( BOOKINGS_URL );
		await expect( page.locator( '[data-booking]' ).first() ).toBeVisible();
		await page.getByLabel( 'Search bookings' ).fill( wanted );
		const quick = await exportCsv( page );
		expect( quick.emails ).toEqual( [ wanted ] );

		await page.getByLabel( 'Search bookings' ).fill( 'no-such-client-anywhere' );
		await expect( page.getByRole( 'button', { name: 'Export CSV' } ) ).toBeEnabled();
		await expect( page.getByText( 'No matching bookings' ) ).toBeVisible();
		await expect( page.getByRole( 'button', { name: 'Export CSV' } ) ).toBeDisabled();
	} );
} );
