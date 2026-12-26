// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { firstInvalid, isEmail, validateDetails } from './validation';

describe( 'validateDetails', () => {
	it( 'asks for every required field in order', () => {
		const errors = validateDetails( { name: ' ', email: '', phone: '\t', description: '' } );
		expect( errors ).toEqual( {
			name: 'Enter your name.',
			email: 'Enter your email.',
			phone: 'Enter your phone number.',
		} );
		expect( firstInvalid( errors ) ).toBe( 'name' );
		expect( firstInvalid( { phone: 'x', email: 'y' } ) ).toBe( 'email' );
	} );

	it( 'checks the email format', () => {
		expect(
			validateDetails( { name: 'A', email: 'a@b', phone: '1', description: '' } ).email,
		).toBe( 'Enter a valid email.' );
		expect( isEmail( ' sam@example.com ' ) ).toBe( true );
		expect( isEmail( 'sam@example' ) ).toBe( false );
		expect(
			validateDetails( { name: 'A', email: 'a@b.co', phone: '1', description: '' } ),
		).toEqual( {} );
	} );

	it( 'checks the service questions after the details, in their order', () => {
		const questions = [
			{ id: 'carsize1', type: 'select' as const, label: 'Car', required: true, options: [ 'S' ] },
			{ id: 'agree123', type: 'checkbox' as const, label: 'Ok', required: true, options: [] },
		];
		const fields = { name: 'A', email: 'a@b.co', phone: '1', description: '' };
		const errors = validateDetails( fields, questions, {} );
		expect( Object.keys( errors ) ).toEqual( [ 'answers.carsize1', 'answers.agree123' ] );
		expect( firstInvalid( errors, questions ) ).toBe( 'answers.carsize1' );
		expect( firstInvalid( { ...errors, phone: 'x' }, questions ) ).toBe( 'phone' );
		expect( validateDetails( fields, questions, { carsize1: 'S', agree123: 'yes' } ) ).toEqual(
			{},
		);
	} );
} );
