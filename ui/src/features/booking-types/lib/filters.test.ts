// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { clampedPage, matchesFilters, resolveSelection, summaryText } from './filters';
import type { BookingType } from '@/types/api';

const service = ( id: number, name: string, active = true ): BookingType => ( {
	id,
	name,
	price: 0,
	duration: 30,
	active,
} );

describe( 'matchesFilters', () => {
	it( 'checks status and a case-insensitive name search', () => {
		const web = service( 1, 'Web design', false );
		expect( matchesFilters( web, { status: 'all', search: '' } ) ).toBe( true );
		expect( matchesFilters( web, { status: 'hidden', search: ' WEB ' } ) ).toBe( true );
		expect( matchesFilters( web, { status: 'active', search: '' } ) ).toBe( false );
		expect( matchesFilters( web, { status: 'all', search: 'brand' } ) ).toBe( false );
	} );
} );

describe( 'resolveSelection', () => {
	const list = [ service( 3, 'C' ), service( 1, 'A' ) ];

	it( 'finds the selection by id whatever the order', () => {
		expect( resolveSelection( list, 1 )?.name ).toBe( 'A' );
	} );

	it( 'falls back to the first row, or nothing', () => {
		expect( resolveSelection( list, 99 )?.id ).toBe( 3 );
		expect( resolveSelection( list, null )?.id ).toBe( 3 );
		expect( resolveSelection( [], 1 ) ).toBeUndefined();
	} );
} );

describe( 'summaryText', () => {
	it( 'reads "N active · M hidden"', () => {
		expect( summaryText( { active: 4, hidden: 1 } ) ).toBe( '4 active · 1 hidden' );
		expect( summaryText( { active: 0, hidden: 0 } ) ).toBe( '0 active · 0 hidden' );
	} );
} );

describe( 'clampedPage', () => {
	it( 'steps back to the last page that still has rows', () => {
		expect( clampedPage( 3, 0, 20, 10 ) ).toBe( 2 );
		expect( clampedPage( 5, 0, 20, 10 ) ).toBe( 2 );
	} );

	it( 'does nothing while the page has rows or the list is empty', () => {
		expect( clampedPage( 2, 3, 13, 10 ) ).toBeNull();
		expect( clampedPage( 2, 0, 0, 10 ) ).toBeNull();
		expect( clampedPage( 1, 0, 5, 10 ) ).toBeNull();
	} );
} );
