// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import type { Question } from '@/types/api';
import {
	answerErrors,
	answersPayload,
	answerValues,
	CHECKED,
	displayValue,
	validateAnswers,
} from './questions';

const questions: Question[] = [
	{ id: 'carsize1', type: 'select', label: 'Car size', required: true, options: [ 'S', 'L' ] },
	{ id: 'notes123', type: 'textarea', label: 'Anything else?', required: false, options: [] },
	{ id: 'agree123', type: 'checkbox', label: 'I agree', required: true, options: [] },
];

describe( 'validateAnswers', () => {
	it( 'asks for required answers and a ticked required checkbox', () => {
		expect( validateAnswers( questions, { notes123: 'hi', agree123: '' } ) ).toEqual( {
			'answers.carsize1': 'This field is required.',
			'answers.agree123': 'This field is required.',
		} );
	} );

	it( 'refuses a value that is not one of the options', () => {
		expect(
			validateAnswers( questions, { carsize1: 'XL', agree123: CHECKED } )[ 'answers.carsize1' ],
		).toBe( 'Choose one of the options.' );
	} );

	it( 'accepts a complete set', () => {
		expect( validateAnswers( questions, { carsize1: 'S', agree123: CHECKED } ) ).toEqual( {} );
	} );
} );

describe( 'answersPayload', () => {
	it( 'sends only the questions given, without blanks', () => {
		expect(
			answersPayload( questions, {
				carsize1: ' S ',
				notes123: ' ',
				other999: 'from another service',
			} ),
		).toEqual( { carsize1: 'S' } );
	} );
} );

describe( 'stored answers', () => {
	it( 'become form values and read as the owner sees them', () => {
		const answers = [
			{ id: 'carsize1', type: 'select' as const, label: 'Car size', value: 'S' },
			{ id: 'agree123', type: 'checkbox' as const, label: 'I agree', value: CHECKED },
		];
		expect( answerValues( answers ) ).toEqual( { carsize1: 'S', agree123: CHECKED } );
		expect( answers.map( displayValue ) ).toEqual( [ 'S', 'Yes' ] );
	} );

	it( 'picks the answer errors out of a server response', () => {
		expect( answerErrors( { 'answers.carsize1': 'x', email: 'y' } ) ).toEqual( {
			'answers.carsize1': 'x',
		} );
		expect( answerErrors( { email: 'y' } ) ).toBeUndefined();
	} );
} );
