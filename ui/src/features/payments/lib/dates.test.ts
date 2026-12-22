// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { dayAndTime, fullDate, receiptDate, relativeDay } from './dates';

describe( 'relativeDay', () => {
	it( 'names the days around today', () => {
		expect( relativeDay( '2026-12-16', '2026-12-16' ) ).toBe( 'Today' );
		expect( relativeDay( '2026-12-15', '2026-12-16' ) ).toBe( 'Yesterday' );
		expect( relativeDay( '2026-12-17', '2026-12-16' ) ).toBe( 'Tomorrow' );
		expect( relativeDay( '2026-12-31', '2027-01-01' ) ).toBe( 'Yesterday' );
	} );

	it( 'shows the year only for another year', () => {
		expect( relativeDay( '2026-12-14', '2026-12-16' ) ).toBe( 'Dec 14' );
		expect( relativeDay( '2025-12-14', '2026-12-16' ) ).toBe( 'Dec 14, 2025' );
	} );
} );

describe( 'labels', () => {
	it( 'formats dates and times', () => {
		expect( fullDate( '2026-12-16 08:40:00' ) ).toBe( 'Dec 16, 2026' );
		expect( receiptDate( '2026-12-16 08:40:00' ) ).toMatch( /^Wed, Dec 16, 2026 · 8:40\sAM$/ );
		expect( dayAndTime( '2026-12-17 10:00:00', '2026-12-16' ) ).toMatch( /^Tomorrow · 10:00\sAM$/ );
	} );
} );
