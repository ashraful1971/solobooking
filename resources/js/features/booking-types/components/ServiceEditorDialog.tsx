import { useState } from '@wordpress/element';
import type { FormEvent } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import { Input, Select, Textarea } from '@/components/atoms/Input';
import Switch from '@/components/atoms/Switch';
import FormField from '@/components/molecules/FormField';
import Notice from '@/components/molecules/Notice';
import Dialog from '@/components/organisms/Dialog';
import { formatDuration } from '@/lib/format';
import { currentCurrency, formatMoney } from '@/lib/money';
import type { BookingType } from '@/types/api';
import { useSaveBookingType } from '../api';
import {
	bufferOptionLabel,
	bufferOptions,
	DESCRIPTION_MAX,
	type DepositKind,
	draftToPayload,
	durationOptions,
	effectiveDepositKind,
	estimate,
	NAME_MAX,
	toDraft,
	validateDraft,
	type EditorMode,
} from '../lib/draft';
import { durationLabel } from '../lib/pricing';
import { hasQuestionErrors } from '../lib/questions';
import QuestionsEditor from './QuestionsEditor';

export interface EditorState {
	mode: EditorMode;
	record: BookingType | null;
}

interface ServiceEditorDialogProps {
	state: EditorState;
	defaultBuffer: number;
	onClose: () => void;
	onSaved: ( saved: BookingType, mode: EditorMode ) => void;
	onCloseAutoFocus?: ( event: Event ) => void;
}

const TITLES: Record< EditorMode, () => string > = {
	new: () => __( 'New service', 'solo-booking' ),
	edit: () => __( 'Edit service', 'solo-booking' ),
	duplicate: () => __( 'Duplicate service', 'solo-booking' ),
};

// Reference: design-concepts/coast-v8/services.html (#service-dialog) and services.js (editor).
const ServiceEditorDialog = ( {
	state,
	defaultBuffer,
	onClose,
	onSaved,
	onCloseAutoFocus,
}: ServiceEditorDialogProps ) => {
	const { mode, record } = state;
	const [ draft, setDraft ] = useState( () => toDraft( record, mode ) );
	const [ touched, setTouched ] = useState( false );
	const [ priceTouched, setPriceTouched ] = useState( false );
	const [ depositTouched, setDepositTouched ] = useState( false );
	const [ submitted, setSubmitted ] = useState( false );
	const [ serverError, setServerError ] = useState( '' );
	const save = useSaveBookingType();

	const patch = ( changes: Partial< typeof draft > ) =>
		setDraft( current => ( { ...current, ...changes } ) );
	const errors = validateDraft( draft );
	const kind = effectiveDepositKind( draft );
	const nameMissing = draft.name.trim() === '';
	const { minutes, deposit } = estimate( draft, defaultBuffer );
	const percent = kind === 'percent';
	const free = effectiveDepositKind( { ...draft, depositKind: 'fixed' } ) === '';

	const submit = ( event: FormEvent ) => {
		event.preventDefault();
		setTouched( true );
		setDepositTouched( true );
		setPriceTouched( true );
		setSubmitted( true );
		if ( nameMissing || errors.price || errors.deposit || hasQuestionErrors( draft.questions ) ) {
			return;
		}
		setServerError( '' );
		save.mutate(
			{ id: mode === 'edit' ? record?.id : undefined, payload: draftToPayload( draft ) },
			{
				onSuccess: res => onSaved( res.data, mode ),
				onError: error => setServerError( error.message ),
			},
		);
	};

	const depositError = errors.deposit && depositTouched ? errors.deposit : undefined;

	return (
		<Dialog
			open
			size="md"
			title={ TITLES[ mode ]() }
			onOpenChange={ open => ! open && ! save.isPending && onClose() }
			onCloseAutoFocus={ onCloseAutoFocus }
			onOpenAutoFocus={ event => {
				event.preventDefault();
				const field = ( event.currentTarget as HTMLElement ).querySelector< HTMLInputElement >(
					'#service-name',
				);
				field?.focus();
				if ( mode === 'duplicate' ) {
					field?.select();
				}
			} }
		>
			<form noValidate onSubmit={ submit } className="grid gap-[12px]">
				<FormField
					label={ __( 'Service name', 'solo-booking' ) }
					error={
						touched && nameMissing ? __( 'Enter a service name.', 'solo-booking' ) : undefined
					}
				>
					<Input
						id="service-name"
						placeholder={ __( 'e.g. Strategy session', 'solo-booking' ) }
						value={ draft.name }
						maxLength={ NAME_MAX }
						autoComplete="off"
						onChange={ event => patch( { name: event.target.value } ) }
						onBlur={ () => setTouched( true ) }
					/>
				</FormField>
				<FormField
					label={
						<>
							{ __( 'Description', 'solo-booking' ) }
							<span className="font-normal text-muted">{ __( 'Optional', 'solo-booking' ) }</span>
						</>
					}
				>
					<Textarea
						id="service-description"
						rows={ 2 }
						placeholder={ __( 'What can clients expect?', 'solo-booking' ) }
						value={ draft.description }
						maxLength={ DESCRIPTION_MAX }
						onChange={ event => patch( { description: event.target.value } ) }
					/>
				</FormField>
				<div className="grid grid-cols-2 gap-[14px] max-[631px]:grid-cols-1">
					<FormField label={ __( 'Duration', 'solo-booking' ) }>
						<Select
							id="service-duration"
							value={ draft.duration }
							onChange={ event => patch( { duration: Number( event.target.value ) } ) }
						>
							{ durationOptions( draft.duration ).map( value => (
								<option key={ value } value={ value }>
									{ durationLabel( value ) }
								</option>
							) ) }
						</Select>
					</FormField>
					<FormField
						label={ sprintf(
							/* translators: %s: currency code */
							__( 'Price (%s)', 'solo-booking' ),
							currentCurrency(),
						) }
						error={ priceTouched ? errors.price : undefined }
					>
						<Input
							id="service-price"
							inputMode="decimal"
							placeholder="0.00"
							autoComplete="off"
							value={ draft.priceText }
							onChange={ event => patch( { priceText: event.target.value } ) }
							onBlur={ () => setPriceTouched( true ) }
						/>
					</FormField>
					<FormField label={ __( 'Buffer after session', 'solo-booking' ) }>
						<Select
							id="service-buffer"
							value={ draft.buffer }
							onChange={ event => patch( { buffer: Number( event.target.value ) } ) }
						>
							{ bufferOptions( draft.buffer ).map( value => (
								<option key={ value } value={ value }>
									{ bufferOptionLabel( value, defaultBuffer ) }
								</option>
							) ) }
						</Select>
					</FormField>
					<FormField label={ __( 'Deposit', 'solo-booking' ) }>
						<Select
							id="service-deposit-kind"
							value={ kind }
							disabled={ free }
							onChange={ event => patch( { depositKind: event.target.value as DepositKind } ) }
						>
							<option value="">{ __( 'No deposit', 'solo-booking' ) }</option>
							<option value="percent">{ __( 'Percentage', 'solo-booking' ) }</option>
							<option value="fixed">{ __( 'Fixed amount', 'solo-booking' ) }</option>
						</Select>
					</FormField>
				</div>
				{ kind !== '' && (
					<FormField
						label={
							percent
								? __( 'Deposit (%)', 'solo-booking' )
								: sprintf(
										/* translators: %s: currency code */
										__( 'Deposit (%s)', 'solo-booking' ),
										currentCurrency(),
								  )
						}
						error={ depositError }
					>
						<Input
							id="service-deposit-amount"
							inputMode={ percent ? 'numeric' : 'decimal' }
							autoComplete="off"
							value={ draft.depositText }
							onChange={ event => patch( { depositText: event.target.value } ) }
							onBlur={ () => setDepositTouched( true ) }
						/>
					</FormField>
				) }
				<p
					aria-live="polite"
					className="m-0 flex items-center gap-2 rounded-field bg-estimate-bg px-3 py-[9px] text-ui text-estimate-fg"
				>
					<Icon name="clock" size={ 15 } />
					<span>
						{ sprintf(
							/* translators: %s: total time such as 1h 15m */
							__( '%s on your calendar', 'solo-booking' ),
							formatDuration( minutes ),
						) }
						{ deposit > 0 &&
							` · ${ sprintf(
								/* translators: %s: deposit amount */
								__( '%s deposit', 'solo-booking' ),
								formatMoney( deposit ),
							) }` }
					</span>
				</p>
				<QuestionsEditor
					questions={ draft.questions }
					showErrors={ submitted }
					onChange={ questions => patch( { questions } ) }
				/>
				<div className="flex items-center justify-between gap-3">
					<div>
						<label htmlFor="service-active" className="block cursor-pointer text-ui font-[530]">
							{ __( 'Active', 'solo-booking' ) }
						</label>
						<span className="text-caption text-muted">
							{ __( 'Show this service on your booking page', 'solo-booking' ) }
						</span>
					</div>
					<Switch
						id="service-active"
						labelHidden
						label={ __( 'Active', 'solo-booking' ) }
						checked={ draft.active }
						onCheckedChange={ active => patch( { active } ) }
					/>
				</div>
				{ serverError && (
					<Notice tone="danger" live="assertive">
						{ serverError }
					</Notice>
				) }
				<div className="mt-1 flex flex-wrap justify-end gap-[10px]">
					<Button disabled={ save.isPending } onClick={ onClose }>
						{ __( 'Cancel', 'solo-booking' ) }
					</Button>
					<Button
						type="submit"
						variant="primary"
						loading={ save.isPending }
						disabled={ Boolean( errors.price || errors.deposit ) }
					>
						{ mode === 'edit'
							? __( 'Save changes', 'solo-booking' )
							: __( 'Create service', 'solo-booking' ) }
					</Button>
				</div>
			</form>
		</Dialog>
	);
};

export default ServiceEditorDialog;
