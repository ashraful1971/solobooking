// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { equalValue, fromServer, parseAvailability, toServer } from './values';

describe( 'settings values', () => {
	it( 'applies the server defaults when options are unset', () => {
		const values = fromServer( {} );
		expect( values.accept_cash ).toBe( true );
		expect( values.notif_new_booking ).toBe( true );
		expect( values.allow_customer_cancel ).toBe( true );
		expect( values.form_design ).toBe( 'coast' );
		expect( values.timezone_mode ).toBe( 'business' );
		expect( values.currency ).toBe( 'USD' );
		expect( values.min_notice ).toBe( '1' );
		expect( values.reminder_hours ).toBe( '24' );
		expect( values.availability.monday ).toEqual( [ [ 540, 1260 ] ] );
		expect( values.email_reminder_subject ).toBe( '' );
	} );

	it( 'reads the stored formats', () => {
		const values = fromServer( {
			accept_cash: '0',
			notif_new_booking: 'false',
			allow_customer_cancel: '0',
			form_design: 'tempo',
			timezone_mode: 'customer',
			availability: JSON.stringify( {
				monday: [
					{ start: '09:00:00', end: '12:00:00' },
					{ start: '13:00:00', end: '23:59:59' },
				],
			} ),
		} );
		expect( values.accept_cash ).toBe( false );
		expect( values.notif_new_booking ).toBe( false );
		expect( values.allow_customer_cancel ).toBe( false );
		expect( values.form_design ).toBe( 'tempo' );
		expect( values.timezone_mode ).toBe( 'customer' );
		expect( values.availability.monday ).toEqual( [
			[ 540, 720 ],
			[ 780, 1440 ],
		] );
		expect( values.availability.tuesday ).toEqual( [] );
	} );

	it( 'falls back for unknown designs and unreadable hours', () => {
		expect( fromServer( { form_design: 'retro' } ).form_design ).toBe( 'coast' );
		expect( parseAvailability( 'nope' ).friday ).toEqual( [ [ 540, 1260 ] ] );
	} );

	it( 'writes the server formats for the given keys only', () => {
		const values = {
			...fromServer( {} ),
			accept_cash: false,
			notif_new_booking: false,
			allow_customer_cancel: true,
			name: '  Ana  ',
		};
		values.availability = {
			...values.availability,
			monday: [
				[ 780, 1440 ],
				[ 540, 720 ],
			],
			sunday: [],
		};
		const payload = toServer( values, [
			'accept_cash',
			'notif_new_booking',
			'allow_customer_cancel',
			'name',
			'availability',
		] );

		expect( payload.accept_cash ).toBe( '0' );
		expect( payload.notif_new_booking ).toBe( 'false' );
		expect( payload.allow_customer_cancel ).toBe( '1' );
		expect( payload.name ).toBe( 'Ana' );
		expect( JSON.parse( payload.availability ).monday ).toEqual( [
			{ start: '09:00:00', end: '12:00:00' },
			{ start: '13:00:00', end: '23:59:59' },
		] );
		expect( JSON.parse( payload.availability ).sunday ).toEqual( [] );
		expect( Object.keys( payload ) ).toHaveLength( 5 );
	} );

	it( 'never emits Stripe keys or unknown keys', () => {
		const values = { ...fromServer( {} ), stripe_secret_key: 'sk_live_x' } as ReturnType<
			typeof fromServer
		>;
		expect(
			toServer( values, [
				'stripe_secret_key',
				'stripe_publishable_key',
				'stripe_webhook_secret',
				'bio',
			] ),
		).toEqual( {
			bio: '',
		} );
	} );

	it( 'compares hours by ranges, not by JSON text or order', () => {
		const a = parseAvailability(
			JSON.stringify( {
				tuesday: [],
				monday: [
					{ start: '13:00', end: '14:00' },
					{ start: '09:00', end: '10:00' },
				],
			} ),
		);
		const b = parseAvailability(
			JSON.stringify( {
				monday: [
					{ start: '09:00:00', end: '10:00:00' },
					{ start: '13:00:00', end: '14:00:00' },
				],
			} ),
		);
		expect( equalValue( 'availability', a, b ) ).toBe( true );
		expect( equalValue( 'availability', a, { ...b, friday: [ [ 0, 60 ] ] } ) ).toBe( false );
	} );
} );
