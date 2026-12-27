// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { bookAgainUrl, manageTokenFromSearch } from './manage';

describe( 'manageTokenFromSearch', () => {
	it( 'reads a valid token', () => {
		expect( manageTokenFromSearch( '?sb_manage=abc_DEF-123' ) ).toBe( 'abc_DEF-123' );
	} );

	it( 'ignores missing or malformed tokens', () => {
		expect( manageTokenFromSearch( '' ) ).toBe( '' );
		expect( manageTokenFromSearch( '?sb_manage=a/b' ) ).toBe( '' );
	} );
} );

describe( 'bookAgainUrl', () => {
	it( 'drops the token and keeps the rest', () => {
		expect( bookAgainUrl( 'https://x.test/book/?a=1&sb_manage=tok' ) ).toBe(
			'https://x.test/book/?a=1',
		);
	} );
} );
