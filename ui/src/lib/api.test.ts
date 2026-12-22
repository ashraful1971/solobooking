// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { ApiError } from './api';

describe( 'ApiError', () => {
	it( 'is an Error carrying the HTTP status and server code', () => {
		const error = new ApiError( 'Taken', 409, 'slot_unavailable' );
		expect( error ).toBeInstanceOf( Error );
		expect( error.message ).toBe( 'Taken' );
		expect( error.status ).toBe( 409 );
		expect( error.code ).toBe( 'slot_unavailable' );
	} );
	it( 'leaves the code undefined when the server sends none', () => {
		expect( new ApiError( 'Nope', 422 ).code ).toBeUndefined();
	} );
} );
