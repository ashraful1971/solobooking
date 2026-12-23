import { createInterpolateElement } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Link } from 'react-router';
import Notice from '@/components/molecules/Notice';
import { GroupTitle, Grouping, SelectField, ToggleRow, withValue } from '../components/parts';
import StripeRow, { stripeReady } from '../stripe/StripeRow';
import { fieldId, type SectionProps } from '../types';

const currencies = () => [
	{ value: 'USD', label: __( 'USD — US dollar', 'solo-booking' ) },
	{ value: 'EUR', label: __( 'EUR — Euro', 'solo-booking' ) },
	{ value: 'GBP', label: __( 'GBP — British pound', 'solo-booking' ) },
	{ value: 'AUD', label: __( 'AUD — Australian dollar', 'solo-booking' ) },
	{ value: 'CAD', label: __( 'CAD — Canadian dollar', 'solo-booking' ) },
	{ value: 'CHF', label: __( 'CHF — Swiss franc', 'solo-booking' ) },
	{ value: 'INR', label: __( 'INR — Indian rupee', 'solo-booking' ) },
];

const PaymentsSection = ( { values, set, snapshot, errors }: SectionProps ) => (
	<>
		<Grouping>
			<GroupTitle icon="card">{ __( 'Payment methods', 'solo-booking' ) }</GroupTitle>
			<StripeRow snapshot={ snapshot } />
			<ToggleRow
				id={ fieldId( 'accept_cash' ) }
				title={ __( 'Accept cash', 'solo-booking' ) }
				hint={ __( 'Let clients book now and pay in person.', 'solo-booking' ) }
				checked={ values.accept_cash }
				onChange={ checked => set( 'accept_cash', checked ) }
			/>
			{ ! values.accept_cash && ! stripeReady( snapshot ) && (
				<Notice tone="warning" live="polite">
					{ __(
						'Clients can’t book services that require a deposit until you enable cash or set up Stripe.',
						'solo-booking',
					) }
				</Notice>
			) }
		</Grouping>
		<Grouping>
			<GroupTitle icon="cash">{ __( 'Pricing', 'solo-booking' ) }</GroupTitle>
			<SelectField
				id={ fieldId( 'currency' ) }
				label={ __( 'Currency', 'solo-booking' ) }
				hint={ __(
					'For your prices and new bookings. Existing bookings keep their currency and are left out of your totals.',
					'solo-booking',
				) }
				value={ values.currency }
				options={ withValue( currencies(), values.currency ) }
				onChange={ value => set( 'currency', value ) }
				error={ errors.currency }
			/>
			<p className="text-body text-ink-soft">
				{ createInterpolateElement(
					__( 'Set prices and deposits for each service in <a>Services</a>.', 'solo-booking' ),
					{ a: <Link to="/booking_types" className="sb-settings-link" /> },
				) }
			</p>
		</Grouping>
	</>
);

export default PaymentsSection;
