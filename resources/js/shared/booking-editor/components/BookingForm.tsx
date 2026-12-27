import { useState } from '@wordpress/element';
import type { FormEvent } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import { Input, Select, Textarea } from '@/components/atoms/Input';
import Switch from '@/components/atoms/Switch';
import FormField from '@/components/molecules/FormField';
import Notice from '@/components/molecules/Notice';
import { depositCents, formatMoney } from '@/lib/money';
import { ApiError } from '@/lib/api';
import {
	answerErrors,
	answersPayload,
	answerKey,
	answerValues,
	validateAnswers,
} from '@/lib/questions';
import type { Booking, BookingType } from '@/types/api';
import { useCreateBooking, useUpdateBooking } from '../api';
import { priceLabel } from '../lib/payment';
import { isSlotConflict, slotTime, type SlotConflict } from '../lib/slots';
import { validateBookingForm, type BookingFormValues } from '../lib/validation';
import QuestionField from './QuestionField';
import SlotPicker from './SlotPicker';

export interface BookingPrefill {
	name?: string;
	email?: string;
	phone?: string;
	booking_type_id?: number;
	date?: string;
	start_time?: string;
}

interface BookingFormProps {
	services: BookingType[];
	today: string;
	/** Editing this booking; omitted for a new one. */
	booking?: Booking;
	prefill?: BookingPrefill;
	onCancel: () => void;
	onSaved: ( booking: Booking ) => void;
}

type Field = 'name' | 'email' | 'phone';

const depositOf = ( service?: BookingType ): number =>
	service
		? depositCents( service.price, service.deposit_type ?? undefined, service.deposit_amount ?? 0 )
		: 0;

function initialValues(
	services: BookingType[],
	today: string,
	booking?: Booking,
	prefill?: BookingPrefill,
): BookingFormValues {
	if ( booking ) {
		return {
			bookingTypeId: booking.booking_type_id,
			date: booking.start_local.slice( 0, 10 ),
			time: booking.start_local.slice( 11, 16 ),
			name: booking.name,
			email: booking.email ?? '',
			phone: booking.phone ?? '',
			notes: booking.description ?? '',
			answers: answerValues( booking.answers ),
			paidInCash: false,
			notify: false,
		};
	}
	const preferred = services.find( service => service.id === prefill?.booking_type_id );
	const date = prefill?.date && prefill.date >= today ? prefill.date : today;
	return {
		bookingTypeId: ( preferred ?? services[ 0 ] )?.id ?? 0,
		date,
		time: prefill?.start_time && date === prefill.date ? slotTime( prefill.start_time ) : null,
		name: prefill?.name ?? '',
		email: prefill?.email ?? '',
		phone: prefill?.phone ?? '',
		notes: '',
		answers: {},
		paidInCash: false,
		notify: true,
	};
}

// Reference: design-concepts/coast-v8/booking-editor.js (openBookingForm, #reservation).
const BookingForm = ( {
	services,
	today,
	booking,
	prefill,
	onCancel,
	onSaved,
}: BookingFormProps ) => {
	const [ values, setValues ] = useState( () =>
		initialValues( services, today, booking, prefill ),
	);
	const [ touched, setTouched ] = useState< Partial< Record< Field, boolean > > >( {} );
	const [ submitted, setSubmitted ] = useState( false );
	const [ conflict, setConflict ] = useState< SlotConflict | null >( null );
	const [ saveError, setSaveError ] = useState( '' );
	const [ serverAnswerErrors, setServerAnswerErrors ] = useState< Record< string, string > >( {} );
	const create = useCreateBooking();
	const update = useUpdateBooking();
	const saving = create.isPending || update.isPending;

	const service = services.find( item => item.id === values.bookingTypeId );
	const deposit = booking ? 0 : depositOf( service );
	const errors = validateBookingForm( values );
	const questions = service?.questions ?? [];
	const localAnswerErrors = validateAnswers( questions, values.answers );
	const shown = ( field: Field ) => ( submitted || touched[ field ] ? errors[ field ] : undefined );
	const ownStart =
		booking && values.date === booking.start_local.slice( 0, 10 )
			? booking.start_local.slice( 11, 16 )
			: undefined;
	const minDate =
		booking && booking.start_local.slice( 0, 10 ) < today
			? booking.start_local.slice( 0, 10 )
			: today;

	const patch = ( changes: Partial< BookingFormValues > ) => {
		setSaveError( '' );
		setValues( current => ( { ...current, ...changes } ) );
	};

	// Picking a time, date or service answers the conflict notice.
	const repick = ( changes: Partial< BookingFormValues > ) => {
		setConflict( null );
		patch( changes );
	};

	const submit = ( event: FormEvent ) => {
		event.preventDefault();
		setSubmitted( true );
		if (
			Object.keys( errors ).length > 0 ||
			Object.keys( localAnswerErrors ).length > 0 ||
			! values.time ||
			saving
		) {
			return;
		}
		setSaveError( '' );
		const common = {
			booking_type_id: values.bookingTypeId,
			name: values.name.trim(),
			email: values.email.trim(),
			phone: values.phone.trim(),
			description: values.notes.trim(),
			answers: answersPayload( questions, values.answers ),
			date: values.date,
			start_time: values.time,
		};
		const handlers = {
			onSuccess: onSaved,
			onError: ( error: Error ) => {
				if ( isSlotConflict( error ) ) {
					setConflict( { date: values.date, time: values.time as string } );
					setValues( current => ( { ...current, time: null } ) );
					return;
				}
				const fromServer = error instanceof ApiError ? answerErrors( error.errors ) : undefined;
				const shownHere = questions.some( question => fromServer?.[ answerKey( question.id ) ] );
				setServerAnswerErrors( shownHere && fromServer ? fromServer : {} );
				if ( ! shownHere ) {
					setSaveError( error.message );
				}
			},
		};
		if ( booking ) {
			update.mutate( { id: booking.id, ...common }, handlers );
		} else {
			create.mutate(
				{
					...common,
					payment_status: deposit > 0 && values.paidInCash ? 'paid' : 'unpaid',
					notify_customer: values.notify,
				},
				handlers,
			);
		}
	};

	const field = ( name: Field ) => ( {
		value: values[ name ],
		invalid: Boolean( shown( name ) ),
		autoComplete: 'off',
		onChange: ( event: { target: { value: string } } ) => patch( { [ name ]: event.target.value } ),
		onBlur: () => setTouched( current => ( { ...current, [ name ]: true } ) ),
	} );

	return (
		<form noValidate onSubmit={ submit } className="grid gap-[15px] short:gap-[11px]">
			<div className="grid grid-cols-2 gap-x-[14px] gap-y-[15px] short:gap-y-[11px] max-[600px]:grid-cols-1">
				<div className="grid gap-[6px]">
					<FormField
						label={ __( 'Service', 'solo-booking' ) }
						hint={
							booking
								? __(
										'For another service, cancel this booking and add a new one.',
										'solo-booking',
								  )
								: undefined
						}
					>
						<Select
							value={ values.bookingTypeId }
							disabled={ Boolean( booking ) }
							onChange={ event =>
								repick( { bookingTypeId: Number( event.target.value ), time: null } )
							}
						>
							{ services.map( item => (
								<option key={ item.id } value={ item.id }>
									{ item.name }
								</option>
							) ) }
						</Select>
					</FormField>
				</div>
				<SlotPicker
					bookingTypeId={ values.bookingTypeId }
					date={ values.date }
					time={ values.time }
					minDate={ minDate }
					rate={
						service
							? sprintf(
									/* translators: 1: duration in minutes, 2: price or "Free" */
									__( '%1$d min · %2$s', 'solo-booking' ),
									service.duration,
									priceLabel( service.price ),
							  )
							: undefined
					}
					excludeBookingId={ booking?.id }
					currentStart={ ownStart }
					conflict={ conflict }
					onDateChange={ date => repick( { date, time: null } ) }
					onTimeChange={ time => ( time ? repick( { time } ) : patch( { time } ) ) }
				/>
			</div>
			{ submitted && errors.time && ! conflict && (
				<span role="alert" className="-mt-2 text-meta text-danger-fg">
					{ errors.time }
				</span>
			) }
			<FormField label={ __( 'Client name', 'solo-booking' ) } error={ shown( 'name' ) }>
				<Input placeholder={ __( 'Full name', 'solo-booking' ) } { ...field( 'name' ) } />
			</FormField>
			<div className="grid grid-cols-2 gap-[14px] max-[600px]:grid-cols-1">
				<FormField label={ __( 'Email', 'solo-booking' ) } error={ shown( 'email' ) }>
					<Input
						type="email"
						placeholder={ __( 'name@example.com', 'solo-booking' ) }
						{ ...field( 'email' ) }
					/>
				</FormField>
				<FormField label={ __( 'Phone', 'solo-booking' ) } error={ shown( 'phone' ) }>
					<Input
						type="tel"
						placeholder={ __( 'Phone number', 'solo-booking' ) }
						{ ...field( 'phone' ) }
					/>
				</FormField>
			</div>
			<FormField
				label={
					<>
						{ __( 'Notes', 'solo-booking' ) }
						<span className="ms-1 font-[420] text-muted">{ __( 'Optional', 'solo-booking' ) }</span>
					</>
				}
			>
				<Textarea
					rows={ 2 }
					maxLength={ 2000 }
					placeholder={ __( 'Anything to remember for this appointment?', 'solo-booking' ) }
					value={ values.notes }
					onChange={ event => patch( { notes: event.target.value } ) }
					className="min-h-[58px]"
				/>
			</FormField>
			{ questions.map( question => (
				<QuestionField
					key={ question.id }
					question={ question }
					value={ values.answers[ question.id ] ?? '' }
					error={
						( submitted ? localAnswerErrors[ answerKey( question.id ) ] : undefined ) ??
						serverAnswerErrors[ answerKey( question.id ) ]
					}
					onChange={ value => {
						setServerAnswerErrors( current => ( {
							...current,
							[ answerKey( question.id ) ]: '',
						} ) );
						patch( { answers: { ...values.answers, [ question.id ]: value } } );
					} }
				/>
			) ) }
			{ deposit > 0 && (
				<FormField
					label={ sprintf(
						/* translators: %s: deposit amount */
						__( 'Deposit · %s', 'solo-booking' ),
						formatMoney( deposit ),
					) }
				>
					<Select
						value={ values.paidInCash ? 'paid' : 'unpaid' }
						onChange={ event => patch( { paidInCash: event.target.value === 'paid' } ) }
					>
						<option value="unpaid">{ __( 'Not paid yet', 'solo-booking' ) }</option>
						<option value="paid">{ __( 'Paid in cash', 'solo-booking' ) }</option>
					</Select>
				</FormField>
			) }
			{ ! booking && (
				<div className="flex items-center justify-between gap-3">
					<label
						htmlFor="sb-notify-client"
						className="grid cursor-pointer gap-[2px] text-[13px] font-[560]"
					>
						{ __( 'Email the client', 'solo-booking' ) }
						<small className="text-small font-[420] text-muted">
							{ __( 'Sends the booking confirmation.', 'solo-booking' ) }
						</small>
					</label>
					<Switch
						id="sb-notify-client"
						labelHidden
						label={ __( 'Email the client', 'solo-booking' ) }
						checked={ values.notify }
						onCheckedChange={ notify => patch( { notify } ) }
					/>
				</div>
			) }
			{ saveError && (
				<Notice tone="danger" live="assertive">
					<span className="flex items-center gap-[10px]">
						<Icon name="alert" size={ 16 } className="flex-none" />
						{ saveError }
					</span>
				</Notice>
			) }
			<div className="mt-1 flex flex-wrap justify-end gap-[10px] border-t border-line pt-[18px]">
				<Button onClick={ onCancel } disabled={ saving }>
					{ __( 'Cancel', 'solo-booking' ) }
				</Button>
				<Button type="submit" variant="primary" loading={ saving } disabled={ ! values.time }>
					{ booking ? __( 'Save changes', 'solo-booking' ) : __( 'Add booking', 'solo-booking' ) }
				</Button>
			</div>
		</form>
	);
};

export default BookingForm;
