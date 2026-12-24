// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import {
	DEFAULT_FORM_DESIGN,
	designLabel,
	formDesigns,
	isFormDesign,
	previewUrl,
} from './formDesigns';

describe( 'formDesigns', () => {
	it( 'lists the three designs with Coast as the default', () => {
		expect( formDesigns().map( design => design.value ) ).toEqual( [ 'coast', 'bloom', 'tempo' ] );
		expect( DEFAULT_FORM_DESIGN ).toBe( 'coast' );
		expect( designLabel( 'tempo' ) ).toBe( 'Tempo' );
	} );

	it( 'recognises only listed designs', () => {
		expect( isFormDesign( 'bloom' ) ).toBe( true );
		expect( isFormDesign( 'Bloom' ) ).toBe( false );
		expect( isFormDesign( undefined ) ).toBe( false );
	} );

	it( 'adds the owner preview parameter to the page link, keeping its query', () => {
		expect( previewUrl( 'https://example.com/book/?ref=1', 'tempo' ) ).toBe(
			'https://example.com/book/?ref=1&sb_design_preview=tempo',
		);
	} );
} );
