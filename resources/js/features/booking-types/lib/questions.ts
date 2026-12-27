import { __ } from '@wordpress/i18n';
import type { Question, QuestionType } from '@/types/api';

/** A question as the editor holds it: options as the text the owner typed, one per line. */
export interface QuestionDraft {
	/** Stable React key; also the server id once saved. */
	key: string;
	id: string;
	type: QuestionType;
	label: string;
	required: boolean;
	optionsText: string;
}

export interface QuestionErrors {
	label?: string;
	options?: string;
}

let next = 0;
const newKey = () => `new-${ ++next }`;

export const toQuestionDrafts = ( questions: Question[] = [] ): QuestionDraft[] =>
	questions.map( question => ( {
		key: question.id,
		id: question.id,
		type: question.type,
		label: question.label,
		required: question.required,
		optionsText: question.options.join( '\n' ),
	} ) );

export const emptyQuestion = (): QuestionDraft => ( {
	key: newKey(),
	id: '',
	type: 'text',
	label: '',
	required: false,
	optionsText: '',
} );

/**
 * Options from the text: trimmed, without blanks or repeats.
 * @param text
 */
export const parseOptions = ( text: string ): string[] =>
	Array.from( new Set( text.split( '\n' ).map( line => line.trim() ) ) ).filter( Boolean );

export const moveQuestion = (
	questions: QuestionDraft[],
	index: number,
	by: -1 | 1,
): QuestionDraft[] => {
	const to = index + by;
	if ( to < 0 || to >= questions.length ) {
		return questions;
	}
	const moved = [ ...questions ];
	[ moved[ index ], moved[ to ] ] = [ moved[ to ], moved[ index ] ];
	return moved;
};

export const validateQuestion = ( question: QuestionDraft ): QuestionErrors => {
	const errors: QuestionErrors = {};
	if ( ! question.label.trim() ) {
		errors.label = __( 'Enter the question.', 'solo-booking' );
	}
	if ( question.type === 'select' && ! parseOptions( question.optionsText ).length ) {
		errors.options = __( 'Add at least one option.', 'solo-booking' );
	}
	return errors;
};

export const hasQuestionErrors = ( questions: QuestionDraft[] ): boolean =>
	questions.some( question => Object.keys( validateQuestion( question ) ).length > 0 );

export const questionsToPayload = ( questions: QuestionDraft[] ): Question[] =>
	questions.map( question => ( {
		id: question.id,
		type: question.type,
		label: question.label.trim(),
		required: question.required,
		options: question.type === 'select' ? parseOptions( question.optionsText ) : [],
	} ) );
