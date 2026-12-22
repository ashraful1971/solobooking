// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { clampedPage, headerSummary, pageSummary } from './pageSummary';

describe( 'headerSummary', () => {
	it( 'reads upcoming and today', () => {
		expect( headerSummary( { upcoming: 10, today: 4, pending: 1, all: 20 } ) ).toBe(
			'10 upcoming · 4 today',
		);
	} );
} );

describe( 'pageSummary', () => {
	it( 'shows a range across pages and a count on one page', () => {
		expect( pageSummary( 1, 6, 10, 6 ) ).toBe( '1–6 of 10 bookings' );
		expect( pageSummary( 2, 6, 10, 4 ) ).toBe( '7–10 of 10 bookings' );
		expect( pageSummary( 1, 6, 300, 6 ) ).toBe( '1–6 of 300 bookings' );
		expect( pageSummary( 1, 6, 4, 4 ) ).toBe( '4 bookings' );
		expect( pageSummary( 1, 6, 1, 1 ) ).toBe( '1 booking' );
	} );
} );

describe( 'clampedPage', () => {
	it( 'steps back only when a later page came back empty', () => {
		expect( clampedPage( 3, 0, 12, 6 ) ).toBe( 2 );
		expect( clampedPage( 2, 0, 3, 6 ) ).toBe( 1 );
		expect( clampedPage( 2, 1, 7, 6 ) ).toBeNull();
		expect( clampedPage( 1, 0, 0, 6 ) ).toBeNull();
	} );
} );
