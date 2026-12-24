// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { readConfig, readDesign } from './config';

const setConfig = ( config: Record< string, unknown > ) => {
	( window as unknown as { soloBooking: unknown } ).soloBooking = config;
};

const mount = ( design?: string ) => {
	const element = document.createElement( 'div' );
	if ( design !== undefined ) {
		element.dataset.design = design;
	}
	return element;
};

describe( 'readDesign', () => {
	it( 'prefers data-design, then the config, then Coast', () => {
		setConfig( { design: 'bloom' } );
		expect( readDesign( mount( 'tempo' ) ) ).toBe( 'tempo' );
		expect( readDesign( mount() ) ).toBe( 'bloom' );
		setConfig( {} );
		expect( readDesign( mount() ) ).toBe( 'coast' );
	} );

	it( 'ignores invalid values', () => {
		setConfig( { design: 'neon' } );
		expect( readDesign( mount( 'retro' ) ) ).toBe( 'coast' );
		setConfig( { design: 'bloom' } );
		expect( readDesign( mount( 'Tempo' ) ) ).toBe( 'bloom' );
	} );
} );

describe( 'readConfig', () => {
	it( 'reads the visitor keys with safe defaults', () => {
		setConfig( {
			owner_name: ' Maya ',
			max_advance: '45',
			style_url: 'https://x.test/frontend.css?ver=1',
		} );
		const config = readConfig( mount() );
		expect( config.ownerName ).toBe( 'Maya' );
		expect( config.maxAdvance ).toBe( 45 );
		expect( config.styleUrl ).toBe( 'https://x.test/frontend.css?ver=1' );
		setConfig( { max_advance: '-3', plugin_url: 'https://x.test/p/' } );
		expect( readConfig( mount() ).maxAdvance ).toBe( 30 );
		expect( readConfig( mount() ).styleUrl ).toBe( 'https://x.test/p/build/frontend.css' );
	} );
} );
