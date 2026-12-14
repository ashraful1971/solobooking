import { useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import type { FormEvent } from 'react';
import { depositCents } from '@/lib/money';
import useFetchBookingTypes from '../hooks/useFetchBookingTypes';
import { refreshNonce, submitBooking } from '../lib/api';
import { formatMoney } from '../lib/locale';
import { availablePaymentMethods, paymentUnavailableNotice } from '../lib/payments';
import { customerTimeZone } from '../lib/timezone';
import {
	getConfig,
	type Confirmation,
	type FieldName,
	type FormValues,
	type PaymentChoice,
} from '../types';
import ConfirmationScreen from './ConfirmationScreen';
import { controlClass, Field, primaryButtonClass } from './fields';
import PaymentMethods from './PaymentMethods';
import SchedulePicker from './SchedulePicker';
import Spinner from './Spinner';
import StripeCheckout from './StripeCheckout';

type Errors = Partial< Record< FieldName, string > >;

const LONG_SERVICE_NAME = 28;

const FIELD_ORDER: FieldName[] = [
	'booking_type_id',
	'start_time',
	'name',
	'phone',
	'email',
	'payment_method',
];

const isEmail = ( value: string ) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( value.trim() );
const EMAIL_ERROR = () => __( 'Please enter a valid email address.', 'solo-booking' );

const emptyValues = (): FormValues => ( {
	booking_type_id: '',
	date: '',
	start_time: '',
	name: '',
	phone: '',
	email: '',
	description: '',
	payment_method: '',
	customer_tz: customerTimeZone(),
} );

export default function BookingForm() {
	const [ values, setValues ] = useState< FormValues >( emptyValues );
	const [ errors, setErrors ] = useState< Errors >( {} );
	const [ serverError, setServerError ] = useState( '' );
	const [ isSubmitting, setIsSubmitting ] = useState( false );
	const [ slotsVersion, setSlotsVersion ] = useState( 0 );
	const [ clientSecret, setClientSecret ] = useState( '' );
	const [ confirmation, setConfirmation ] = useState< Confirmation | null >( null );
	const formRef = useRef< HTMLFormElement >( null );
	const { services, isLoading, hasError } = useFetchBookingTypes();
	const methods = availablePaymentMethods();

	useEffect( () => {
		refreshNonce();
	}, [] );

	useEffect( () => {
		if ( services.length === 1 ) {
			setValues( current => ( { ...current, booking_type_id: String( services[ 0 ].id ) } ) );
		}
	}, [ services ] );

	const service = services.find( item => String( item.id ) === values.booking_type_id );
	const priceCents = service ? service.price : 0;
	const payableCents = service
		? depositCents( priceCents, service.deposit_type, service.deposit_amount ?? 0 )
		: 0;
	const needsPayment = payableCents > 0 && methods.length > 0;
	const cannotTakePayment = payableCents > 0 && methods.length === 0;
	const onlyMethod = needsPayment && methods.length === 1 ? methods[ 0 ] : '';

	useEffect( () => {
		if ( onlyMethod ) {
			setValues( current => ( { ...current, payment_method: onlyMethod } ) );
		}
	}, [ onlyMethod ] );

	const update = < K extends keyof FormValues >( key: K, value: FormValues[ K ] ) => {
		setServerError( '' );
		setErrors( current => ( { ...current, [ key ]: undefined } ) );
		setValues( current => ( { ...current, [ key ]: value } ) );
	};

	const changeService = ( id: string ) => {
		setErrors( current => ( { ...current, booking_type_id: undefined } ) );
		setValues( current => ( { ...current, booking_type_id: id, date: '', start_time: '' } ) );
	};

	const changeDate = ( date: string ) => {
		setValues( current => ( { ...current, date, start_time: '' } ) );
	};

	const validate = (): Errors => {
		const found: Errors = {};
		if ( ! values.booking_type_id ) {
			found.booking_type_id = __( 'Please choose a service.', 'solo-booking' );
		}
		if ( ! values.date || ! values.start_time ) {
			found.start_time = __( 'Please pick an available date and time.', 'solo-booking' );
		}
		if ( ! values.name.trim() ) {
			found.name = __( 'Please enter your name.', 'solo-booking' );
		}
		if ( ! values.phone.trim() ) {
			found.phone = __( 'Please enter your phone number.', 'solo-booking' );
		}
		if ( ! isEmail( values.email ) ) {
			found.email = EMAIL_ERROR();
		}
		if ( needsPayment && ! values.payment_method ) {
			found.payment_method = __( 'Please choose a payment method.', 'solo-booking' );
		}
		return found;
	};

	const focusField = ( field: FieldName ) => {
		formRef.current?.querySelector< HTMLElement >( `[data-sb-field="${ field }"]` )?.focus();
	};

	const showConfirmation = () => {
		const redirect = getConfig().redirect_url;
		if ( redirect ) {
			window.location.href = redirect;
			return;
		}
		setClientSecret( '' );
		setConfirmation( {
			service: service?.name ?? '',
			date: values.date,
			startTime: values.start_time,
		} );
	};

	const handleSubmit = async ( event: FormEvent ) => {
		event.preventDefault();
		const found = validate();
		setErrors( found );
		const firstInvalid = FIELD_ORDER.find( field => found[ field ] );
		if ( firstInvalid ) {
			focusField( firstInvalid );
			return;
		}

		setIsSubmitting( true );
		setServerError( '' );
		const result = await submitBooking( {
			...values,
			payment_method: needsPayment ? values.payment_method : '',
		} );
		setIsSubmitting( false );

		if ( ! result.ok && result.status === 422 ) {
			setSlotsVersion( version => version + 1 );
		}
		if ( ! result.ok && result.status === 409 ) {
			setValues( current => ( { ...current, start_time: '' } ) );
			setSlotsVersion( version => version + 1 );
			setErrors( {
				start_time: __(
					'That time is no longer available. Please pick another time.',
					'solo-booking',
				),
			} );
			focusField( 'start_time' );
			return;
		}
		if ( ! result.ok ) {
			setServerError(
				result.message ||
					__( 'We could not complete your booking. Please try again.', 'solo-booking' ),
			);
			return;
		}
		if ( result.data?.client_secret ) {
			setClientSecret( result.data.client_secret );
			return;
		}
		showConfirmation();
	};

	const reset = () => {
		setConfirmation( null );
		setClientSecret( '' );
		setValues( emptyValues() );
		setErrors( {} );
	};

	let content;
	if ( confirmation ) {
		content = <ConfirmationScreen confirmation={ confirmation } onReset={ reset } />;
	} else if ( clientSecret ) {
		content = (
			<StripeCheckout
				clientSecret={ clientSecret }
				amountCents={ payableCents }
				onSuccess={ showConfirmation }
			/>
		);
	} else if ( hasError ) {
		content = (
			<p role="alert" className="text-sm font-medium text-red-700">
				{ __( "Couldn't load services. Please refresh to try again.", 'solo-booking' ) }
			</p>
		);
	} else if ( isLoading ) {
		content = (
			<div className="flex justify-center py-8 text-zinc-700" role="status">
				<Spinner className="h-7 w-7" />
				<span className="sr-only">{ __( 'Loading', 'solo-booking' ) }</span>
			</div>
		);
	} else if ( services.length === 0 ) {
		content = (
			<p className="text-sm text-zinc-700">
				{ __( 'No services are available for booking right now.', 'solo-booking' ) }
			</p>
		);
	} else {
		content = (
			<form ref={ formRef } onSubmit={ handleSubmit } noValidate className="space-y-5">
				<Field
					name="booking_type_id"
					label={ __( 'Service', 'solo-booking' ) }
					error={ errors.booking_type_id }
					hint={ service && service.name.length > LONG_SERVICE_NAME ? service.name : undefined }
					required
				>
					{ control => (
						<select
							{ ...control }
							className={ `${ controlClass } truncate` }
							value={ values.booking_type_id }
							onChange={ event => changeService( event.target.value ) }
						>
							<option value="">{ __( 'Choose a service', 'solo-booking' ) }</option>
							{ services.map( item => (
								<option key={ item.id } value={ String( item.id ) }>
									{ item.name }
								</option>
							) ) }
						</select>
					) }
				</Field>

				{ cannotTakePayment && (
					<p
						role="status"
						className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900"
					>
						{ paymentUnavailableNotice() }
					</p>
				) }

				{ service && ! cannotTakePayment && (
					<SchedulePicker
						key={ service.id }
						serviceId={ String( service.id ) }
						date={ values.date }
						startTime={ values.start_time }
						error={ errors.start_time }
						refreshKey={ slotsVersion }
						onDateChange={ changeDate }
						onTimeChange={ time => update( 'start_time', time ) }
					/>
				) }

				{ ! cannotTakePayment && (
					<>
						<Field
							name="name"
							label={ __( 'Name', 'solo-booking' ) }
							error={ errors.name }
							required
						>
							{ control => (
								<input
									{ ...control }
									className={ controlClass }
									type="text"
									autoComplete="name"
									maxLength={ 150 }
									placeholder={ __( 'Your full name', 'solo-booking' ) }
									value={ values.name }
									onChange={ event => update( 'name', event.target.value ) }
								/>
							) }
						</Field>

						<Field
							name="phone"
							label={ __( 'Phone', 'solo-booking' ) }
							error={ errors.phone }
							required
						>
							{ control => (
								<input
									{ ...control }
									className={ controlClass }
									type="tel"
									autoComplete="tel"
									maxLength={ 30 }
									placeholder={ __( 'Your phone number', 'solo-booking' ) }
									value={ values.phone }
									onChange={ event => update( 'phone', event.target.value ) }
								/>
							) }
						</Field>

						<Field
							name="email"
							label={ __( 'Email', 'solo-booking' ) }
							error={ errors.email }
							required
						>
							{ control => (
								<input
									{ ...control }
									className={ controlClass }
									type="email"
									autoComplete="email"
									maxLength={ 254 }
									placeholder={ __( 'you@example.com', 'solo-booking' ) }
									value={ values.email }
									onChange={ event => update( 'email', event.target.value ) }
									onBlur={ () => {
										if ( values.email.trim() && ! isEmail( values.email ) ) {
											setErrors( current => ( { ...current, email: EMAIL_ERROR() } ) );
										}
									} }
								/>
							) }
						</Field>

						<Field name="description" label={ __( 'Message (optional)', 'solo-booking' ) }>
							{ control => (
								<textarea
									{ ...control }
									className={ `${ controlClass } h-auto min-h-24 py-2` }
									rows={ 3 }
									placeholder={ __(
										'Anything we should know before your appointment?',
										'solo-booking',
									) }
									value={ values.description }
									onChange={ event => update( 'description', event.target.value ) }
								/>
							) }
						</Field>

						{ needsPayment && (
							<PaymentMethods
								methods={ methods }
								value={ values.payment_method }
								error={ errors.payment_method }
								onChange={ ( method: PaymentChoice ) => update( 'payment_method', method ) }
							/>
						) }

						{ priceCents > 0 && (
							<dl className="space-y-1 border-t border-zinc-200 pt-3 text-sm">
								<div className="flex justify-between">
									<dt className="text-zinc-700">{ __( 'Total', 'solo-booking' ) }</dt>
									<dd className="font-semibold">{ formatMoney( priceCents ) }</dd>
								</div>
								{ values.payment_method === 'stripe' && payableCents < priceCents && (
									<div className="flex justify-between">
										<dt className="text-zinc-700">{ __( 'Due now (deposit)', 'solo-booking' ) }</dt>
										<dd className="font-semibold">{ formatMoney( payableCents ) }</dd>
									</div>
								) }
							</dl>
						) }

						<div aria-live="assertive">
							{ serverError && (
								<p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
									{ serverError }
								</p>
							) }
						</div>

						<button type="submit" disabled={ isSubmitting } className={ primaryButtonClass }>
							{ isSubmitting && <Spinner /> }
							{ values.payment_method === 'stripe' && payableCents > 0
								? sprintf(
										/* translators: %s: formatted amount due now, e.g. "$25.00" */
										__( 'Continue to payment (%s)', 'solo-booking' ),
										formatMoney( payableCents ),
								  )
								: __( 'Book now', 'solo-booking' ) }
						</button>
					</>
				) }
			</form>
		);
	}

	return content;
}
