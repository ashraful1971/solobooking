// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import metadata from '../blocks/booking-form/block.json';
import { BLOCK_NAME, shortcode } from './embed';

describe( 'embed', () => {
	it( 'names the registered block', () => {
		expect( BLOCK_NAME ).toBe( metadata.name );
	} );

	it( 'builds the shortcode, with an optional design', () => {
		expect( shortcode() ).toBe( '[solo-booking]' );
		expect( shortcode( 'bloom' ) ).toBe( '[solo-booking design="bloom"]' );
	} );
} );
