import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import IconButton from '@/components/atoms/IconButton';
import { Input, Select, Textarea } from '@/components/atoms/Input';
import Switch from '@/components/atoms/Switch';
import FormField from '@/components/molecules/FormField';
import { QUESTION_TYPES } from '@/lib/questions';
import type { QuestionType } from '@/types/api';
import {
	emptyQuestion,
	moveQuestion,
	type QuestionDraft,
	validateQuestion,
} from '../lib/questions';

interface QuestionsEditorProps {
	questions: QuestionDraft[];
	onChange: ( questions: QuestionDraft[] ) => void;
	/** Show every question's errors, after a submit. */
	showErrors: boolean;
}

// No V8 mock-up: built from the dialog's own fields, the Active row's caption and the mini icon buttons.
const QuestionsEditor = ( { questions, onChange, showErrors }: QuestionsEditorProps ) => {
	// A reordered card is moved in the DOM, which drops focus; put it back on the same control.
	const [ focusId, setFocusId ] = useState( '' );
	useEffect( () => {
		if ( focusId ) {
			document.getElementById( focusId )?.focus();
			setFocusId( '' );
		}
	}, [ focusId ] );

	const update = ( index: number, changes: Partial< QuestionDraft > ) =>
		onChange(
			questions.map( ( question, at ) =>
				at === index ? { ...question, ...changes } : question,
			),
		);

	const move = ( index: number, by: -1 | 1, controlId: string ) => {
		const target = questions[ index + by ];
		onChange( moveQuestion( questions, index, by ) );
		// At the edge the button is disabled, so focus moves to its twin.
		const edge = index + by === 0 || index + by === questions.length - 1;
		setFocusId(
			edge && target
				? controlId.replace( by < 0 ? '-up' : '-down', by < 0 ? '-down' : '-up' )
				: controlId,
		);
	};

	const remove = ( index: number ) => {
		onChange( questions.filter( ( _, at ) => at !== index ) );
		const neighbour = questions[ index + 1 ] ?? questions[ index - 1 ];
		setFocusId( neighbour ? `question-${ neighbour.key }-label` : 'service-add-question' );
	};

	const add = () => {
		const question = emptyQuestion();
		onChange( [ ...questions, question ] );
		setFocusId( `question-${ question.key }-label` );
	};

	return (
		<section aria-labelledby="service-questions-title" className="grid gap-[10px]">
			<div>
				<h3 id="service-questions-title" className="m-0 text-ui font-[530] text-ink">
					{ __( 'Questions for clients', 'solo-booking' ) }
				</h3>
				<span className="text-caption text-muted">
					{ __( 'Asked on the details step', 'solo-booking' ) }
				</span>
			</div>
			{ questions.length > 0 && (
				<ol className="m-0 grid list-none gap-[10px] p-0">
					{ questions.map( ( question, index ) => {
						const id = `question-${ question.key }`;
						const errors = showErrors ? validateQuestion( question ) : {};
						const position = sprintf(
							/* translators: %d: question number */
							__( 'question %d', 'solo-booking' ),
							index + 1,
						);
						return (
							<li
								key={ question.key }
								className="grid gap-[10px] rounded-field border border-line bg-surface-sunken p-3"
							>
								<div className="grid grid-cols-[1fr_168px] gap-[10px] max-[631px]:grid-cols-1">
									<FormField label={ __( 'Question', 'solo-booking' ) } error={ errors.label }>
										<Input
											id={ `${ id }-label` }
											placeholder={ __( 'e.g. Which car do you drive?', 'solo-booking' ) }
											autoComplete="off"
											value={ question.label }
											onChange={ event => update( index, { label: event.target.value } ) }
										/>
									</FormField>
									<FormField label={ __( 'Answer type', 'solo-booking' ) }>
										<Select
											id={ `${ id }-type` }
											value={ question.type }
											onChange={ event =>
												update( index, { type: event.target.value as QuestionType } )
											}
										>
											{ QUESTION_TYPES.map( type => (
												<option key={ type.value } value={ type.value }>
													{ type.label() }
												</option>
											) ) }
										</Select>
									</FormField>
								</div>
								{ question.type === 'select' && (
									<FormField
										label={ __( 'Options, one per line', 'solo-booking' ) }
										error={ errors.options }
									>
										<Textarea
											id={ `${ id }-options` }
											rows={ 3 }
											className="min-h-[72px]"
											placeholder={ [
												__( 'Small', 'solo-booking' ),
												__( 'Medium', 'solo-booking' ),
												__( 'Large', 'solo-booking' ),
											].join( '\n' ) }
											value={ question.optionsText }
											onChange={ event => update( index, { optionsText: event.target.value } ) }
										/>
									</FormField>
								) }
								<div className="flex items-center justify-between gap-3">
									<Switch
										id={ `${ id }-required` }
										size="sm"
										label={ __( 'Required', 'solo-booking' ) }
										checked={ question.required }
										onCheckedChange={ required => update( index, { required } ) }
									/>
									<div className="flex gap-1">
										<IconButton
											id={ `${ id }-up` }
											icon="arrowUp"
											variant="ghost"
											size="xs"
											/* translators: %s: e.g. "question 2" */
											label={ sprintf( __( 'Move %s up', 'solo-booking' ), position ) }
											disabled={ index === 0 }
											onClick={ () => move( index, -1, `${ id }-up` ) }
										/>
										<IconButton
											id={ `${ id }-down` }
											icon="arrowDown"
											variant="ghost"
											size="xs"
											/* translators: %s: e.g. "question 2" */
											label={ sprintf( __( 'Move %s down', 'solo-booking' ), position ) }
											disabled={ index === questions.length - 1 }
											onClick={ () => move( index, 1, `${ id }-down` ) }
										/>
										<IconButton
											icon="trash"
											variant="ghost"
											size="xs"
											className="text-danger-fg"
											/* translators: %s: e.g. "question 2" */
											label={ sprintf( __( 'Remove %s', 'solo-booking' ), position ) }
											onClick={ () => remove( index ) }
										/>
									</div>
								</div>
							</li>
						);
					} ) }
				</ol>
			) }
			<div>
				<Button id="service-add-question" size="sm" icon="plus" onClick={ add }>
					{ __( 'Add question', 'solo-booking' ) }
				</Button>
			</div>
		</section>
	);
};

export default QuestionsEditor;
