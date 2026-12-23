import type { Appearance, Stripe } from '@stripe/stripe-js';
import { loadStripe } from '@stripe/stripe-js/pure';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { useMemo, useRef, useState } from '@wordpress/element';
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
	returnUrl: string;
	confirming: boolean;
	onPaid: () => void;
}

export default function StripeCheckout( {
	clientSecret,
	amountCents,
	accent,
	stripeKey,
	returnUrl,
	confirming,
	onPaid,
}: Props ) {
	const stripe = useMemo< Promise< Stripe | null > >(
		() => loadStripe( stripeKey ),
		[ stripeKey ],
	);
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
				returnUrl={ returnUrl }
				confirming={ confirming }
				onPaid={ onPaid }
			/>
		</Elements>
	);
}

function CheckoutForm( {
	amountCents,
	returnUrl,
	confirming,
	onPaid,
}: Pick< Props, 'amountCents' | 'returnUrl' | 'confirming' | 'onPaid' > ) {
	const [ paying, setPaying ] = useState( false );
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
			confirmParams: { return_url: returnUrl },
			redirect: 'if_required',
		} );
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
			{ error && <InfoNotice text={ error } alert /> }
			<Button type="submit" variant="primary" busy={ paying || confirming } disabled={ ! stripe }>
				{ ! paying && ! confirming && <Icon name="lock" /> }
				{ label }
			</Button>
		</form>
	);
}
