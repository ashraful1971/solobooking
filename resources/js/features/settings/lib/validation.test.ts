// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { fieldError, isEmail, isSiteLink, validateDraft } from './validation';
import { fromServer } from './values';
import type { DayKey } from './hours';

const ORDER: DayKey[] = [
	'monday',
	'tuesday',
	'wednesday',
	'thursday',
	'friday',
	'saturday',
	'sunday',
];
const state = {
	redirectMode: 'message' as const,
	redirectModeChanged: false,
	host: 'example.com',
	weekOrder: ORDER,
};

describe( 'settings validation', () => {
	it( 'checks emails like the browser and WordPress', () => {
		expect( isEmail( 'ana@example.com' ) ).toBe( true );
		expect( isEmail( 'ana@localhost' ) ).toBe( false );
		expect( isEmail( 'ana example.com' ) ).toBe( false );
	} );

	it( 'accepts only full links on this site', () => {
		expect( isSiteLink( 'https://example.com/thanks/', 'example.com' ) ).toBe( true );
		expect( isSiteLink( 'http://example.com', 'example.com' ) ).toBe( true );
		expect( isSiteLink( '/thanks/', 'example.com' ) ).toBe( false );
		expect( isSiteLink( 'https://evil.test/', 'example.com' ) ).toBe( false );
		expect( isSiteLink( 'https://user:pw@example.com/', 'example.com' ) ).toBe( false );
		expect( isSiteLink( 'javascript:alert(1)', 'example.com' ) ).toBe( false );
	} );

	it( 'requires the name and contact email only once edited', () => {
		const values = fromServer( {} );
		expect( validateDraft( values, [ 'availability' ], state ) ).toBeNull();
		expect( validateDraft( values, [ 'name' ], state ) ).toEqual( {
			key: 'name',
			section: 'profile',
			message: 'Please complete this field.',
			target: 'name',
		} );
		expect(
			fieldError( 'reply_to_email', { ...values, reply_to_email: '' }, 'example.com' ),
		).toBeNull();
	} );

	it( 'checks in order: profile, then hours, then the redirect', () => {
		const values = {
			...fromServer( {} ),
			admin_email: 'bad',
			redirect_url: 'https://evil.test',
		};
		values.availability = { ...values.availability, monday: [ [ 600, 540 ] ] };
		expect(
			validateDraft( values, [ 'admin_email', 'availability', 'redirect_url' ], {
				...state,
				redirectMode: 'redirect',
			} )?.key,
		).toBe( 'admin_email' );
		expect(
			validateDraft( values, [ 'availability', 'redirect_url' ], {
				...state,
				redirectMode: 'redirect',
			} ),
		).toMatchObject( {
			section: 'availability',
			target: 'slot-monday-0-end',
		} );
		expect(
			validateDraft( values, [ 'redirect_url' ], { ...state, redirectMode: 'redirect' } )?.message,
		).toBe( 'Enter a full link on example.com, including https://' );
		expect(
			validateDraft( { ...values, redirect_url: '' }, [], {
				...state,
				redirectMode: 'redirect',
				redirectModeChanged: true,
			} )?.key,
		).toBe( 'redirect_url' );
		expect( validateDraft( values, [ 'redirect_url' ], state ) ).toBeNull();
	} );
} );
