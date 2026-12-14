import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { dayAhead } from './support/dates';
import { EMAIL_PREFIX, uniqueEmail } from './support/run-id';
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

	test( 'Export CSV downloads the bookings matching the search, then all bookings once it is cleared', async ( { page } ) => {
		const firstEmail = uniqueEmail( 'export-first' );
		const secondEmail = uniqueEmail( 'export-second' );
		seedBooking( firstEmail, dayAhead( 7 ).iso, '09:00' );
		seedBooking( secondEmail, dayAhead( 7 ).iso, '10:00' );

		await page.goto( BOOKINGS_URL );
		await expect( page.getByLabel( 'Search bookings' ) ).toBeVisible();
		await expect( page.getByText( firstEmail ) ).toBeVisible();
		await expect( page.getByText( secondEmail ) ).toBeVisible();

		await page.getByLabel( 'Search bookings' ).fill( firstEmail );
		await expect( page.getByText( secondEmail ) ).toHaveCount( 0 );

		const filtered = await exportCsv( page );
		expect( filtered.filename ).toMatch( /^solo-booking-bookings-\d{4}-\d{2}-\d{2}\.csv$/ );
		expect( filtered.header ).toEqual( HEADER );
		expect( filtered.emails ).toContain( firstEmail );
		expect( filtered.emails ).not.toContain( secondEmail );

		await page.getByLabel( 'Search bookings' ).fill( '' );
		await expect( page.getByText( secondEmail ) ).toBeVisible();

		const all = await exportCsv( page );
		expect( all.filename ).toMatch( /^solo-booking-bookings-\d{4}-\d{2}-\d{2}\.csv$/ );
		expect( all.header ).toEqual( HEADER );
		expect( all.emails ).toContain( firstEmail );
		expect( all.emails ).toContain( secondEmail );
	} );
} );
