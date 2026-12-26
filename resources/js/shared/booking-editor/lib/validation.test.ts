// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { validateBookingForm, type BookingFormValues } from './validation';

const values: BookingFormValues = {
	bookingTypeId: 1,
	date: '2026-12-17',
	time: '10:00',
	name: 'Sam Rivera',
	email: 'sam@example.com',
	phone: '+1 202 555 0140',
	notes: '',
	answers: {},
	paidInCash: false,
	notify: true,
};

describe( 'validateBookingForm', () => {
	it( 'accepts a complete form', () => {
		expect( validateBookingForm( values ) ).toEqual( {} );
	} );
	it( 'names each missing or invalid field', () => {
		expect(
			validateBookingForm( { ...values, name: ' ', email: 'sam@', phone: '', time: null } ),
		).toEqual( {
			name: 'Enter the client name.',
			email: 'Enter a valid email address.',
			phone: 'Enter a phone number.',
			time: 'Choose a time.',
		} );
	} );
} );
