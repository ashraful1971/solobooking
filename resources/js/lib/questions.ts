import { __ } from '@wordpress/i18n';
import type { Answer, Question, QuestionType } from '@/types/api';

/** The value a ticked checkbox is sent and stored as. */
export const CHECKED = 'yes';

/** Longest answer of each type; the server refuses longer ones. */
export const ANSWER_MAX: Record< QuestionType, number > = {
	text: 255,
	textarea: 2000,
	select: 255,
	checkbox: 3,
};

/** Every question type, in the order the owner picks from. */
export const QUESTION_TYPES: { value: QuestionType; label: () => string }[] = [
	{ value: 'text', label: () => __( 'Short answer', 'solo-booking' ) },
	{ value: 'textarea', label: () => __( 'Paragraph', 'solo-booking' ) },
	{ value: 'select', label: () => __( 'Dropdown', 'solo-booking' ) },
	{ value: 'checkbox', label: () => __( 'Checkbox', 'solo-booking' ) },
];

/** Answers being filled in, keyed by question id. */
export type AnswerValues = Record< string, string >;

/**
 * The key a question's error has, in the form and in the server's response.
 * @param id
 */
export const answerKey = ( id: string ): `answers.${ string }` => `answers.${ id }`;

/**
 * The answer errors of a server response, or undefined when it has none.
 * @param errors
 */
export function answerErrors(
	errors: Record< string, string > = {},
): Record< string, string > | undefined {
	const found = Object.entries( errors ).filter( ( [ key ] ) => key.startsWith( 'answers.' ) );
	return found.length ? Object.fromEntries( found ) : undefined;
}

/**
 * Check the answers to `questions`; errors are keyed by `answerKey()`.
 * @param questions
 * @param values
 */
export function validateAnswers(
	questions: Question[],
	values: AnswerValues,
): Record< string, string > {
	const errors: Record< string, string > = {};
	for ( const question of questions ) {
		const value = ( values[ question.id ] ?? '' ).trim();
		if ( ! value ) {
			if ( question.required ) {
				errors[ answerKey( question.id ) ] = __( 'This field is required.', 'solo-booking' );
			}
		} else if ( question.type === 'select' && ! question.options.includes( value ) ) {
			errors[ answerKey( question.id ) ] = __( 'Choose one of the options.', 'solo-booking' );
		}
	}
	return errors;
}

/**
 * The answers to send: only the given questions', blanks left out.
 * @param questions
 * @param values
 */
export function answersPayload( questions: Question[], values: AnswerValues ): AnswerValues {
	const payload: AnswerValues = {};
	for ( const question of questions ) {
		const value = ( values[ question.id ] ?? '' ).trim();
		if ( value ) {
			payload[ question.id ] = value;
		}
	}
	return payload;
}

/**
 * Stored answers as form values.
 * @param answers
 */
export const answerValues = ( answers: Answer[] = [] ): AnswerValues =>
	Object.fromEntries( answers.map( answer => [ answer.id, answer.value ] ) );

/**
 * An answer as the owner reads it.
 * @param answer
 */
export const displayValue = ( answer: Answer ): string =>
	answer.type === 'checkbox' ? __( 'Yes', 'solo-booking' ) : answer.value;
