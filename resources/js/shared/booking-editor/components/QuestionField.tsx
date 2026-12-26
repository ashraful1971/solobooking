import { useId } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Checkbox from '@/components/atoms/Checkbox';
import { Input, Select, Textarea } from '@/components/atoms/Input';
import FormField from '@/components/molecules/FormField';
import { ANSWER_MAX, CHECKED } from '@/lib/questions';
import type { Question } from '@/types/api';

interface QuestionFieldProps {
	question: Question;
	value: string;
	error?: string;
	onChange: ( value: string ) => void;
}

/**
 * One of the service's questions, drawn like the form's other fields.
 * @param root0
 * @param root0.question
 * @param root0.value
 * @param root0.error
 * @param root0.onChange
 */
const QuestionField = ( { question, value, error, onChange }: QuestionFieldProps ) => {
	const id = `sb-answer-${ question.id }`;
	const errorId = `${ useId() }-error`;

	if ( question.type === 'checkbox' ) {
		return (
			<div className="grid gap-[6px]">
				<Checkbox
					id={ id }
					label={ question.label }
					checked={ value === CHECKED }
					invalid={ Boolean( error ) }
					aria-describedby={ error ? errorId : undefined }
					onChange={ event => onChange( event.target.checked ? CHECKED : '' ) }
				/>
				{ error && (
					<span id={ errorId } role="alert" className="text-meta text-danger-fg">
						{ error }
					</span>
				) }
			</div>
		);
	}

	const label = (
		<>
			{ question.label }
			{ ! question.required && (
				<span className="ms-1 font-[420] text-muted">{ __( 'Optional', 'solo-booking' ) }</span>
			) }
		</>
	);
	const common = { id, invalid: Boolean( error ), value };

	let control;
	if ( question.type === 'select' ) {
		control = (
			<Select { ...common } onChange={ event => onChange( event.target.value ) }>
				<option value="">{ __( 'Choose…', 'solo-booking' ) }</option>
				{ question.options.map( option => (
					<option key={ option } value={ option }>
						{ option }
					</option>
				) ) }
			</Select>
		);
	} else if ( question.type === 'textarea' ) {
		control = (
			<Textarea
				{ ...common }
				rows={ 2 }
				maxLength={ ANSWER_MAX.textarea }
				className="min-h-[58px]"
				onChange={ event => onChange( event.target.value ) }
			/>
		);
	} else {
		control = (
			<Input
				{ ...common }
				maxLength={ ANSWER_MAX.text }
				autoComplete="off"
				onChange={ event => onChange( event.target.value ) }
			/>
		);
	}

	// A single child, so FormField ties the label and the error to it.
	return (
		<FormField label={ label } error={ error }>
			{ control }
		</FormField>
	);
};

export default QuestionField;
