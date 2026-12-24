// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { DEFAULT_PREFERENCES, fromConfig, revertFailed, withPreference } from './merge';

describe( 'fromConfig', () => {
	it( 'falls back to the defaults when the config has no preferences', () => {
		expect( fromConfig( undefined ) ).toEqual( DEFAULT_PREFERENCES );
	} );

	it( 'takes known boolean keys and ignores everything else', () => {
		expect(
			fromConfig( { coastal: false, reduce_motion: true, statistics: 'no', extra: true } ),
		).toEqual( {
			statistics: true,
			coastal: false,
			section_icons: true,
			reduce_motion: true,
		} );
	} );
} );

describe( 'withPreference', () => {
	it( 'applies one change optimistically without touching the others', () => {
		const next = withPreference( DEFAULT_PREFERENCES, 'coastal', false );
		expect( next ).toEqual( { ...DEFAULT_PREFERENCES, coastal: false } );
		expect( DEFAULT_PREFERENCES.coastal ).toBe( true );
	} );

	it( 'reverts a failed save back to the previous value', () => {
		const optimistic = withPreference( DEFAULT_PREFERENCES, 'section_icons', false );
		expect( withPreference( optimistic, 'section_icons', true ) ).toEqual( DEFAULT_PREFERENCES );
	} );
} );

describe( 'revertFailed', () => {
	it( 'rolls back the first of two overlapping saves when only it fails', () => {
		let state = withPreference( DEFAULT_PREFERENCES, 'coastal', false );
		state = withPreference( state, 'section_icons', false );
		state = revertFailed( state, { coastal: false }, { coastal: true } );
		expect( state ).toEqual( { ...DEFAULT_PREFERENCES, section_icons: false } );
	} );

	it( 'leaves a key the owner toggled again after the failed save', () => {
		let state = withPreference( DEFAULT_PREFERENCES, 'coastal', false );
		state = withPreference( state, 'coastal', true );
		state = withPreference( state, 'coastal', false );
		expect( revertFailed( state, { coastal: true }, { coastal: false } ) ).toEqual( state );
	} );
} );
