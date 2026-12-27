import type { Appearance, Stripe } from '@stripe/stripe-js';
import { loadStripe } from '@stripe/stripe-js/pure';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { useEffect, useMemo, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { money } from '../../flow/format';
import Icon from '../atoms/Icon';
import Button from '../atoms/Button';
import InfoNotice from '../molecules/InfoNotice';

interface Props {
	clientSecret: string;
	amountCents: number;
	accent: string;
	stripeKey: string;
	confirming: boolean;
	onPaid: () => Promise< void >;
	/** The payment was cancelled, as it is when the hold runs out. */
	onClosed: () => Promise< void >;
	onLeave: () => Promise< void >;
}

type CheckoutFormProps = Pick<
	Props,
	'amountCents' | 'confirming' | 'onPaid' | 'onClosed' | 'onLeave'
> & { loadFailed: boolean };

export default function StripeCheckout( {
	clientSecret,
	amountCents,
	accent,
	stripeKey,
	confirming,
	onPaid,
	onClosed,
	onLeave,
}: Props ) {
	const [ loadFailed, setLoadFailed ] = useState( false );
	const stripe = useMemo< Promise< Stripe | null > >(
		() => loadStripe( stripeKey ),
		[ stripeKey ],
	);
	useEffect( () => {
		stripe.catch( () => setLoadFailed( true ) );
	}, [ stripe ] );
	// Stripe's iframe cannot see the shadow root's fonts, so it uses the system stack.
	const appearance: Appearance = {
		theme: 'stripe',
		variables: {
			colorPrimary: accent,
			borderRadius: '9px',
			fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
		},
	};
	return (
		<Elements stripe={ stripe } options={ { clientSecret, appearance } }>
			<CheckoutForm
				amountCents={ amountCents }
				confirming={ confirming }
				onPaid={ onPaid }
				onClosed={ onClosed }
				onLeave={ onLeave }
				loadFailed={ loadFailed }
			/>
		</Elements>
	);
}

function CheckoutForm( {
	amountCents,
	confirming,
	onPaid,
	onClosed,
	onLeave,
	loadFailed,
}: CheckoutFormProps ) {
	const [ paying, setPaying ] = useState( false );
	const [ leaving, setLeaving ] = useState( false );
	const [ error, setError ] = useState( '' );
	const latch = useRef( false );
	const stripe = useStripe();
	const elements = useElements();

	const pay = async ( event: { preventDefault: () => void } ) => {
		event.preventDefault();
		if ( ! stripe || ! elements || latch.current ) {
			return;
		}
		latch.current = true;
		setPaying( true );
		setError( '' );
		const result = await stripe.confirmPayment( {
			elements,
			// This page picks the checkout up again and only then moves on to the thank-you page.
			confirmParams: { return_url: window.location.href },
			redirect: 'if_required',
		} );
		if ( result.error?.code === 'payment_intent_unexpected_state' ) {
			// Closed since the form was shown: cancelled, or paid already in another tab.
			await ( result.error.payment_intent?.status === 'canceled' ? onClosed() : onPaid() );
			return;
		}
		latch.current = false;
		setPaying( false );
		if ( result.error ) {
			setError(
				result.error.message || __( 'There was a problem with your payment.', 'solo-booking' ),
			);
			return;
		}
		onPaid();
	};

	const leave = async () => {
		if ( latch.current ) {
			return;
		}
		latch.current = true;
		setLeaving( true );
		await onLeave();
	};

	let label = error
		? /* translators: %s: amount */ sprintf(
				__( 'Retry %s', 'solo-booking' ),
				money( amountCents ),
		  )
		: /* translators: %s: amount */ sprintf( __( 'Pay %s', 'solo-booking' ), money( amountCents ) );
	if ( paying ) {
		label = __( 'Processing…', 'solo-booking' );
	} else if ( confirming ) {
		label = __( 'Confirming…', 'solo-booking' );
	}

	return (
		<form onSubmit={ pay } noValidate>
			<div className="card-field">
				<PaymentElement />
			</div>
			{ loadFailed && (
				<InfoNotice
					text={ __(
						'The card form couldn’t load. Check your connection or ad blocker, then reload this page.',
						'solo-booking',
					) }
					alert
				/>
			) }
			{ error && <InfoNotice text={ error } alert /> }
			<Button
				type="submit"
				variant="primary"
				busy={ paying || confirming }
				disabled={ ! stripe || leaving }
			>
				{ ! paying && ! confirming && <Icon name="lock" /> }
				{ label }
			</Button>
			{ ! confirming && (
				<Button variant="back" busy={ leaving } disabled={ paying } onClick={ leave }>
					{ __( 'Choose another time', 'solo-booking' ) }
				</Button>
			) }
		</form>
	);
}
