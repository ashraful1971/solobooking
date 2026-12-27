import { __ } from '@wordpress/i18n';
import { useRef } from '@wordpress/element';
import type { FormEvent } from 'react';
import type { BookingFlow } from '../hooks/useBookingFlow';
import { billText, submitLabel } from '../flow/billing';
import { isEmail } from '../flow/validation';
import Button from '../components/atoms/Button';
import Icon from '../components/atoms/Icon';
import Field from '../components/molecules/Field';
import Heading from '../components/molecules/Heading';
import InfoNotice from '../components/molecules/InfoNotice';
import PaymentChoice from '../components/molecules/PaymentChoice';
import QuestionField from '../components/molecules/QuestionField';
import { answerKey } from '@/lib/questions';

export default function DetailsView( { flow }: { flow: BookingFlow } ) {
	const { state, service, methods, dispatch } = flow;
	const form = useRef< HTMLFormElement >( null );
	if ( ! service ) {
		return null;
	}
	const { fields, errors } = state;
	const set = ( key: keyof typeof fields ) => ( value: string ) =>
		dispatch( { type: 'SET_FIELD', key, value } );

	const submit = async ( event: FormEvent ) => {
		event.preventDefault();
		const invalid = await flow.submit();
		if ( invalid ) {
			form.current?.querySelector< HTMLElement >( `[name="${ invalid }"]` )?.focus();
		}
	};

	const blurEmail = () => {
		if ( fields.email.trim() && ! isEmail( fields.email ) ) {
			dispatch( {
				type: 'INVALID',
				errors: { ...errors, email: __( 'Enter a valid email.', 'solo-booking' ) },
			} );
		}
	};

	const busyLabel =
		state.method === 'stripe' && methods.length
			? __( 'Preparing checkout…', 'solo-booking' )
			: __( 'Confirming…', 'solo-booking' );

	return (
		<>
			<div className="section">
				<Heading>{ __( 'Your details', 'solo-booking' ) }</Heading>
			</div>
			<form ref={ form } noValidate onSubmit={ submit }>
				<div className="fields">
					<Field
						name="name"
						label={ __( 'Full name', 'solo-booking' ) }
						type="text"
						autoComplete="name"
						maxLength={ 150 }
						required
						wide
						value={ fields.name }
						error={ errors.name }
						onValue={ set( 'name' ) }
					/>
					<Field
						name="email"
						label={ __( 'Email', 'solo-booking' ) }
						type="email"
						autoComplete="email"
						maxLength={ 254 }
						required
						value={ fields.email }
						error={ errors.email }
						onValue={ set( 'email' ) }
						onBlur={ blurEmail }
					/>
					<Field
						name="phone"
						label={ __( 'Phone', 'solo-booking' ) }
						type="tel"
						autoComplete="tel"
						maxLength={ 30 }
						required
						value={ fields.phone }
						error={ errors.phone }
						onValue={ set( 'phone' ) }
					/>
					<Field
						name="description"
						label={
							<>
								{ __( 'Message', 'solo-booking' ) }{ ' ' }
								<span>{ __( '(optional)', 'solo-booking' ) }</span>
							</>
						}
						multiline
						wide
						maxLength={ 1200 }
						value={ fields.description }
						onValue={ set( 'description' ) }
					/>
					{ ( service.questions ?? [] ).map( question => (
						<QuestionField
							key={ question.id }
							question={ question }
							value={ state.answers[ question.id ] ?? '' }
							error={ errors[ answerKey( question.id ) ] }
							onValue={ value => dispatch( { type: 'SET_ANSWER', id: question.id, value } ) }
						/>
					) ) }
				</div>
				<PaymentChoice
					methods={ methods }
					value={ state.method }
					onChange={ method => dispatch( { type: 'SET_METHOD', method } ) }
				/>
				<div className="bill" aria-live="polite">
					{ billText( service, methods.length ? state.method : '' ) }
				</div>
				{ errors.form && <InfoNotice text={ errors.form } alert /> }
				<Button type="submit" variant="primary" busy={ state.submitting }>
					{ state.submitting
						? busyLabel
						: submitLabel( service, methods.length ? state.method : '' ) }
					{ ! state.submitting && <Icon name="arrow" /> }
				</Button>
				<div className="bottom">
					<Button
						variant="back"
						onClick={ () => dispatch( { type: 'OPEN_TIME' } ) }
						disabled={ state.submitting }
					>
						<Icon name="back" />
						{ __( 'Date & time', 'solo-booking' ) }
					</Button>
				</div>
			</form>
		</>
	);
}
