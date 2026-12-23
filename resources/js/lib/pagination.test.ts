// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { clampedPage } from './pagination';

describe( 'clampedPage', () => {
	it( 'steps back to the last page that still has rows', () => {
		expect( clampedPage( 3, 0, 20, 10 ) ).toBe( 2 );
		expect( clampedPage( 5, 0, 20, 10 ) ).toBe( 2 );
		expect( clampedPage( 2, 0, 3, 6 ) ).toBe( 1 );
	} );

	it( 'stays while the page has rows, is the first, or nothing is left', () => {
		expect( clampedPage( 2, 3, 13, 10 ) ).toBeNull();
		expect( clampedPage( 1, 0, 5, 10 ) ).toBeNull();
		expect( clampedPage( 2, 0, 0, 10 ) ).toBeNull();
	} );
} );
