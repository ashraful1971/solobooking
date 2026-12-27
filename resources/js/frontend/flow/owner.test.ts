// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { bookHeading, bookHeadingParts, firstName } from './owner';

describe( 'owner', () => {
	it( 'uses the first name', () => {
		expect( firstName( '  Maya  Bennett ' ) ).toBe( 'Maya' );
		expect( bookHeading( 'Maya Bennett' ) ).toBe( 'Book with Maya' );
		expect( bookHeadingParts( 'Maya Bennett' ) ).toEqual( [ 'Book with', 'Maya', '' ] );
	} );

	it( 'falls back without a name', () => {
		expect( firstName( '' ) ).toBe( '' );
		expect( bookHeading( '' ) ).toBe( 'Book an appointment' );
		expect( bookHeadingParts( undefined ) ).toEqual( [ 'Book an appointment', '', '' ] );
	} );
} );
