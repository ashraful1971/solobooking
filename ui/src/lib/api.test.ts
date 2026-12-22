// eslint-disable-next-line import/no-extraneous-dependencies
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { api, ApiError } from './api';

const respond = ( status: number, body: unknown ) =>
	jest.fn(
		async () => ( { ok: status < 300, status, json: async () => body } ) as unknown as Response,
	);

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

describe( 'api errors', () => {
	beforeEach( () => {
		( window as unknown as { soloBooking: unknown } ).soloBooking = {
			rest_url: 'https://x.test/wp-json/',
			nonce: 'n',
		};
	} );
	afterEach( () => {
		jest.restoreAllMocks();
	} );

	it( 'throws an ApiError with the status, code and field errors', async () => {
		global.fetch = respond( 422, {
			success: false,
			code: 'invalid',
			message: 'Choose one of the available form designs.',
			errors: { form_design: 'Choose one of the available form designs.' },
		} ) as typeof fetch;

		const error = ( await api.post( 'options', {} ).catch( e => e ) ) as ApiError;
		expect( error ).toBeInstanceOf( ApiError );
		expect( error.message ).toBe( 'Choose one of the available form designs.' );
		expect( error.status ).toBe( 422 );
		expect( error.code ).toBe( 'invalid' );
		expect( error.errors ).toEqual( { form_design: 'Choose one of the available form designs.' } );
	} );

	it( 'keeps an empty map when the server sends no field errors', async () => {
		global.fetch = respond( 500, { errors: {} } ) as typeof fetch;

		const error = ( await api.get( 'options' ).catch( e => e ) ) as ApiError;
		expect( error.status ).toBe( 500 );
		expect( error.errors ).toEqual( {} );
		expect( error.message ).toBe( 'Request failed (500)' );
	} );
} );
