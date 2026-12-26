import { __ } from '@wordpress/i18n';
import { ANSWER_MAX, answerKey, CHECKED } from '@/lib/questions';
import type { Question } from '@/types/api';
import Field from './Field';

interface Props {
	question: Question;
	value: string;
	error?: string;
	onValue: ( value: string ) => void;
}

const optional = () => <span>{ __( '(optional)', 'solo-booking' ) }</span>;

/**
 * One of the service's questions, in the look of the form's other fields.
 * @param root0
 * @param root0.question
 * @param root0.value
 * @param root0.error
 * @param root0.onValue
 */
export default function QuestionField( { question, value, error, onValue }: Props ) {
	const name = answerKey( question.id );
	const label = question.required ? (
		question.label
	) : (
		<>
			{ question.label } { optional() }
		</>
	);
	const described = error
		? { 'aria-invalid': true as const, 'aria-describedby': `err-${ name }` }
		: {};
	const errorText = error && (
		<small className="error" id={ `err-${ name }` }>
			{ error }
		</small>
	);

	if ( question.type === 'select' ) {
		return (
			<label className="field wide" htmlFor={ `sb-${ name }` }>
				{ label }
				<select
					id={ `sb-${ name }` }
					name={ name }
					value={ value }
					onChange={ event => onValue( event.target.value ) }
					{ ...described }
				>
					<option value="">{ __( 'Choose…', 'solo-booking' ) }</option>
					{ question.options.map( option => (
						<option key={ option } value={ option }>
							{ option }
						</option>
					) ) }
				</select>
				{ errorText }
			</label>
		);
	}

	if ( question.type === 'checkbox' ) {
		return (
			<div className="field wide">
				<label className="check" htmlFor={ `sb-${ name }` }>
					<input
						id={ `sb-${ name }` }
						name={ name }
						type="checkbox"
						checked={ value === CHECKED }
						onChange={ event => onValue( event.target.checked ? CHECKED : '' ) }
						{ ...described }
					/>
					<span className="check-text">
						{ question.label } { ! question.required && optional() }
					</span>
				</label>
				{ errorText }
			</div>
		);
	}

	return (
		<Field
			name={ name }
			label={ label }
			type="text"
			wide
			multiline={ question.type === 'textarea' }
			maxLength={ ANSWER_MAX[ question.type ] }
			value={ value }
			error={ error }
			onValue={ onValue }
		/>
	);
}
