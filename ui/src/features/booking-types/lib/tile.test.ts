// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { TILE_CLASSES, TILE_COLORS, tileColorOf, tileInitial } from './tile';

describe( 'tileInitial', () => {
	it( 'upper-cases the first letter', () => {
		expect( tileInitial( '  strategy session' ) ).toBe( 'S' );
		expect( tileInitial( 'élan studio' ) ).toBe( 'É' );
	} );

	it( 'keeps a grapheme that upper-casing would split', () => {
		expect( tileInitial( 'ßtyle' ) ).toBe( 'ß' );
	} );

	it( 'takes a whole emoji sequence and CJK characters', () => {
		expect( tileInitial( '👩‍💻 Studio' ) ).toBe( '👩‍💻' );
		expect( tileInitial( '相談' ) ).toBe( '相' );
	} );

	it( 'falls back to a question mark for an empty name', () => {
		expect( tileInitial( '   ' ) ).toBe( '?' );
	} );
} );

describe( 'tileColorOf', () => {
	it( 'uses the stored colour', () => {
		expect( tileColorOf( { id: 1, tile_color: 'rose' } ) ).toBe( 'rose' );
	} );

	it( 'derives from the id when none or an unknown one is stored', () => {
		expect( tileColorOf( { id: 1 } ) ).toBe( 'peach' );
		expect( tileColorOf( { id: 3, tile_color: null } ) ).toBe( 'aqua' );
		expect( tileColorOf( { id: 9, tile_color: 'teal' } ) ).toBe( 'peach' );
		expect( tileColorOf( { id: 0 } ) ).toBe( 'peach' );
	} );

	it( 'has a class set for every colour', () => {
		expect( Object.keys( TILE_CLASSES ).sort() ).toEqual( [ ...TILE_COLORS ].sort() );
	} );
} );
