// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { restUrl } from './restUrl';

describe( 'restUrl', () => {
	it( 'appends the route and query to a pretty-permalink root', () => {
		expect( restUrl( 'https://site.test/wp-json/', 'booking_types?page=2' ) ).toBe(
			'https://site.test/wp-json/solo-booking/v1/booking_types?page=2',
		);
		expect( restUrl( 'https://site.test/wp-json/', 'nonce' ) ).toBe(
			'https://site.test/wp-json/solo-booking/v1/nonce',
		);
	} );

	it( 'keeps the query out of rest_route with plain permalinks', () => {
		expect( restUrl( 'https://site.test/index.php?rest_route=/', 'booking_types?page=2' ) ).toBe(
			'https://site.test/index.php?rest_route=/solo-booking/v1/booking_types&page=2',
		);
		expect( restUrl( 'https://site.test/?rest_route=/', 'manage/abc' ) ).toBe(
			'https://site.test/?rest_route=/solo-booking/v1/manage/abc',
		);
	} );
} );
