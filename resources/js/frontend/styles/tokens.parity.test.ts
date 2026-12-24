// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'fs';
import { join } from 'path';

const visitor = readFileSync( join( __dirname, 'base.css' ), 'utf8' );
const admin = readFileSync( join( __dirname, '../../design-system/tokens.css' ), 'utf8' );
const fonts = readFileSync( join( __dirname, '../../design-system/fonts.css' ), 'utf8' );

const token = ( css: string, name: string ) =>
	new RegExp( `${ name }:\\s*([^;]+);` ).exec( css )?.[ 1 ].trim();

describe( 'visitor tokens', () => {
	it( 'use the font families registered in document scope', () => {
		expect( fonts ).toContain( 'font-family: SoloInter;' );
		expect( fonts ).toContain( 'font-family: SoloCardo;' );
		expect( token( visitor, '--font-ui' ) ).toMatch( /^SoloInter,/ );
		expect( token( visitor, '--font-display' ) ).toMatch( /^SoloCardo,/ );
	} );

	it( 'share motion values with the admin design system', () => {
		expect( token( visitor, '--duration-base' ) ).toBe( token( admin, '--sb-duration-base' ) );
		expect( token( visitor, '--ease-emphasis' ) ).toBe( token( admin, '--sb-ease-emphasis' ) );
	} );

	it( 'never read page custom properties or rem sizes', () => {
		const files = [ 'base.css', 'components.css', 'responsive.css' ]
			.map( file => join( __dirname, file ) )
			.concat(
				[ 'coast', 'bloom', 'tempo' ].map( design =>
					join( __dirname, `../designs/${ design }/${ design }.css` ),
				),
			);
		for ( const file of files ) {
			const css = readFileSync( file, 'utf8' );
			expect( css ).not.toMatch( /var\(--sb-/ );
			expect( css ).not.toMatch( /\d(\.\d+)?rem\b/ );
			expect( css ).not.toMatch( /direction:\s*ltr/ );
		}
	} );
} );
