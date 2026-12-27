import { __ } from '@wordpress/i18n';
import { answerKey, type AnswerValues, validateAnswers } from '@/lib/questions';
import type { Question } from '@/types/api';
import type { DetailsFields, FieldErrors, FieldKey, InputKey } from '../types';

export const FIELD_ORDER: FieldKey[] = [ 'name', 'email', 'phone' ];

export const isEmail = ( value: string ) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( value.trim() );

export function validateDetails(
	fields: DetailsFields,
	questions: Question[] = [],
	answers: AnswerValues = {},
): FieldErrors {
	const errors: FieldErrors = validateAnswers( questions, answers );
	if ( ! fields.name.trim() ) {
		errors.name = __( 'Enter your name.', 'solo-booking' );
	}
	if ( ! fields.email.trim() ) {
		errors.email = __( 'Enter your email.', 'solo-booking' );
	} else if ( ! isEmail( fields.email ) ) {
		errors.email = __( 'Enter a valid email.', 'solo-booking' );
	}
	if ( ! fields.phone.trim() ) {
		errors.phone = __( 'Enter your phone number.', 'solo-booking' );
	}
	return errors;
}

/**
 * The first field with an error, in the order of the form; questions come after the details.
 * @param errors
 * @param questions
 */
export function firstInvalid(
	errors: FieldErrors,
	questions: Question[] = [],
): InputKey | undefined {
	const order: InputKey[] = [
		...FIELD_ORDER,
		...questions.map( question => answerKey( question.id ) ),
	];
	return order.find( key => errors[ key ] );
}
