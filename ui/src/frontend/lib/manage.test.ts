// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { bookAgainUrl, manageTimes, manageTokenFromSearch } from './manage';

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

describe( 'manageTimes', () => {
	const booking = {
		start_local: '2026-12-20 09:00:00',
		end_local: '2026-12-20 10:00:00',
		business_tz: 'America/New_York',
		customer_tz: 'Europe/London',
	};

	it( 'shows business time first by default, with the customer zone second', () => {
		const times = manageTimes( booking, 'business', 'en-US' );
		expect( times.primary.zone ).toBe( 'America/New_York' );
		expect( times.primary.range ).toBe( '9:00 AM – 10:00 AM' );
		expect( times.secondary?.zone ).toBe( 'Europe/London' );
		expect( times.secondary?.range ).toContain( '2:00 PM – 3:00 PM' );
	} );

	it( 'puts the customer zone first in customer mode', () => {
		const times = manageTimes( booking, 'customer', 'en-US' );
		expect( times.primary.zone ).toBe( 'Europe/London' );
		expect( times.primary.range ).toBe( '2:00 PM – 3:00 PM' );
		expect( times.secondary?.zone ).toBe( 'America/New_York' );
	} );

	it( 'shows one zone when both match', () => {
		expect(
			manageTimes( { ...booking, customer_tz: 'America/New_York' }, 'customer', 'en-US' ).secondary,
		).toBeNull();
		expect(
			manageTimes( { ...booking, customer_tz: null }, 'customer', 'en-US' ).secondary,
		).toBeNull();
	} );
} );
