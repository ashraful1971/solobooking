import { useRef } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Input';
import FormField from '@/components/molecules/FormField';
import { toast } from '@/components/ui/use-toast';
import { Grouping, TextField } from '../components/parts';
import {
	EMAIL_KINDS,
	MESSAGE_MAX,
	SUBJECT_MAX,
	editableValue,
	emailKey,
	emailKindLabel,
	insertToken,
	isEmailKind,
	overrideFor,
	placeholderLabel,
	type EmailKind,
	type EmailPart,
} from '../lib/templates';
import { fieldId, type SectionProps } from '../types';

type Field = HTMLInputElement | HTMLTextAreaElement;

const TemplatesSection = ( { values, set, snapshot, part, route, errors }: SectionProps ) => {
	const kind: EmailKind = isEmailKind( part ) ? part : 'confirmation';
	const fields = useRef< Partial< Record< EmailPart, Field | null > > >( {} );
	const lastEdited = useRef< EmailPart | null >( null );
	const defaults = snapshot.emailDefaults[ kind ];
	const subjectKey = emailKey( kind, 'subject' );
	const messageKey = emailKey( kind, 'message' );
	const customised = Boolean( values[ subjectKey ] || values[ messageKey ] );

	const update = ( which: EmailPart, value: string ) =>
		set( emailKey( kind, which ), overrideFor( value, defaults[ which ] ) );

	const insert = ( token: string ) => {
		const which = lastEdited.current ?? 'message';
		const field = fields.current[ which ];
		if ( ! field ) {
			return;
		}
		const value = field.value;
		const selection = lastEdited.current
			? { start: field.selectionStart ?? value.length, end: field.selectionEnd ?? value.length }
			: { start: value.length, end: value.length };
		const result = insertToken(
			value,
			selection,
			token,
			which === 'subject' ? SUBJECT_MAX : MESSAGE_MAX,
		);
		if ( ! result ) {
			toast( { title: __( 'This field is full', 'solo-booking' ) } );
			return;
		}
		update( which, result.value );
		window.requestAnimationFrame( () => {
			field.focus();
			field.setSelectionRange( result.caret, result.caret );
		} );
	};

	return (
		<Grouping className="sb-settings-template">
			<div className="sb-settings-template-line">
				<div className="sb-settings-kind">
					<FormField label={ __( 'Email type', 'solo-booking' ) }>
						<Select
							id="sb-email-kind"
							value={ kind }
							onChange={ event => {
								lastEdited.current = null;
								route( event.target.value );
							} }
						>
							{ EMAIL_KINDS.map( item => (
								<option key={ item } value={ item }>
									{ emailKindLabel( item ) }
								</option>
							) ) }
						</Select>
					</FormField>
				</div>
				<Button
					variant="plain"
					icon="replay"
					disabled={ ! customised }
					onClick={ () => {
						set( subjectKey, '' );
						set( messageKey, '' );
						toast( { title: __( 'Default wording restored in your draft', 'solo-booking' ) } );
					} }
				>
					{ __( 'Reset to default', 'solo-booking' ) }
				</Button>
			</div>
			<TextField
				id={ fieldId( subjectKey ) }
				label={ __( 'Subject', 'solo-booking' ) }
				maxLength={ SUBJECT_MAX }
				placeholder={ defaults.subject }
				value={ editableValue( values[ subjectKey ], defaults.subject ) }
				inputRef={ element => ( fields.current.subject = element ) }
				onFocus={ () => ( lastEdited.current = 'subject' ) }
				onChange={ value => update( 'subject', value ) }
				error={ errors[ subjectKey ] }
			/>
			<TextField
				id={ fieldId( messageKey ) }
				label={ __( 'Message', 'solo-booking' ) }
				hint={ __(
					'This appears above the appointment details. Select a field to insert a variable.',
					'solo-booking',
				) }
				multiline
				rows={ 6 }
				maxLength={ MESSAGE_MAX }
				placeholder={ defaults.message }
				value={ editableValue( values[ messageKey ], defaults.message ) }
				inputRef={ element => ( fields.current.message = element ) }
				onFocus={ () => ( lastEdited.current = 'message' ) }
				onChange={ value => update( 'message', value ) }
				error={ errors[ messageKey ] }
			/>
			<div
				className="sb-settings-tokens"
				role="group"
				aria-label={ __( 'Insert a variable', 'solo-booking' ) }
			>
				<span aria-hidden="true">{ __( 'Insert', 'solo-booking' ) }</span>
				{ snapshot.placeholders.map( token => (
					<button
						key={ token }
						type="button"
						title={ sprintf(
							/* translators: %s: placeholder such as {customer_name} */
							__( 'Insert %s', 'solo-booking' ),
							`{${ token }}`,
						) }
						onMouseDown={ event => event.preventDefault() }
						onClick={ () => insert( token ) }
					>
						{ placeholderLabel( token ) }
					</button>
				) ) }
			</div>
		</Grouping>
	);
};

export default TemplatesSection;
