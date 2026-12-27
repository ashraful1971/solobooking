// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import {
	emptyQuestion,
	hasQuestionErrors,
	moveQuestion,
	parseOptions,
	questionsToPayload,
	toQuestionDrafts,
	validateQuestion,
	type QuestionDraft,
} from './questions';

const draft = ( changes: Partial< QuestionDraft > = {} ): QuestionDraft => ( {
	...emptyQuestion(),
	label: 'Car size',
	...changes,
} );

describe( 'question drafts', () => {
	it( 'round-trips stored questions with options as lines', () => {
		const stored = [
			{
				id: 'carsize1',
				type: 'select' as const,
				label: 'Car size',
				required: true,
				options: [ 'Small', 'Large' ],
			},
		];
		const drafts = toQuestionDrafts( stored );
		expect( drafts[ 0 ] ).toMatchObject( { key: 'carsize1', optionsText: 'Small\nLarge' } );
		expect( questionsToPayload( drafts ) ).toEqual( stored );
	} );

	it( 'gives every new question its own key and no id', () => {
		const one = emptyQuestion();
		const two = emptyQuestion();
		expect( one.key ).not.toBe( two.key );
		expect( one ).toMatchObject( { id: '', type: 'text', required: false } );
	} );

	it( 'trims options and drops blanks and repeats', () => {
		expect( parseOptions( ' Small \n\nSmall\nLarge ' ) ).toEqual( [ 'Small', 'Large' ] );
	} );

	it( 'sends options for dropdowns only and trims the label', () => {
		const [ text ] = questionsToPayload( [ draft( { label: ' Plate ', optionsText: 'x' } ) ] );
		expect( text ).toMatchObject( { label: 'Plate', options: [] } );
	} );

	it( 'moves a question and stops at the ends', () => {
		const list = [ draft( { key: 'a' } ), draft( { key: 'b' } ), draft( { key: 'c' } ) ];
		expect( moveQuestion( list, 0, 1 ).map( item => item.key ) ).toEqual( [ 'b', 'a', 'c' ] );
		expect( moveQuestion( list, 2, -1 ).map( item => item.key ) ).toEqual( [ 'a', 'c', 'b' ] );
		expect( moveQuestion( list, 0, -1 ) ).toBe( list );
		expect( moveQuestion( list, 2, 1 ) ).toBe( list );
	} );

	it( 'needs a label, and options for a dropdown', () => {
		expect( validateQuestion( draft( { label: ' ' } ) ).label ).toBe( 'Enter the question.' );
		expect( validateQuestion( draft( { type: 'select', optionsText: ' \n ' } ) ).options ).toBe(
			'Add at least one option.',
		);
		expect( validateQuestion( draft( { type: 'select', optionsText: 'Small' } ) ) ).toEqual( {} );
		expect( hasQuestionErrors( [ draft(), draft( { label: '' } ) ] ) ).toBe( true );
		expect( hasQuestionErrors( [ draft() ] ) ).toBe( false );
	} );
} );
