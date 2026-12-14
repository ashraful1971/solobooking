import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { useEffect, useMemo, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { getConfig } from '../types';
import { formatMoney } from '../lib/locale';
import { primaryButtonClass } from './fields';
import Spinner from './Spinner';

interface Props {
	clientSecret: string;
	amountCents: number;
	onSuccess: () => void;
}

export default function StripeCheckout( { clientSecret, amountCents, onSuccess }: Props ) {
	const stripe = useMemo< Promise< Stripe | null > >(
		() => loadStripe( getConfig().stripe_key ?? '' ),
		[],
	);
	const heading = useRef< HTMLHeadingElement >( null );

	useEffect( () => {
		heading.current?.focus();
	}, [] );

	return (
		<section aria-labelledby="sb-pay-heading" className="space-y-4">
			<div className="space-y-1">
				<h2
					id="sb-pay-heading"
					ref={ heading }
					tabIndex={ -1 }
					className="text-lg font-semibold focus:outline-none"
				>
					{ __( 'Complete your payment', 'solo-booking' ) }
				</h2>
				<p className="text-sm text-zinc-600">
					{ __( 'Your time is held for you. Pay to confirm the booking.', 'solo-booking' ) }
				</p>
			</div>
			<Elements stripe={ stripe } options={ { clientSecret } }>
				<CheckoutForm amountCents={ amountCents } onSuccess={ onSuccess } />
			</Elements>
		</section>
	);
}

function CheckoutForm( {
	amountCents,
	onSuccess,
}: {
	amountCents: number;
	onSuccess: () => void;
} ) {
	const [ isPaying, setIsPaying ] = useState( false );
	const [ errorMessage, setErrorMessage ] = useState( '' );
	const stripe = useStripe();
	const elements = useElements();

	const handleSubmit = async ( event: { preventDefault: () => void } ) => {
		event.preventDefault();
		if ( ! stripe || ! elements ) {
			return;
		}
		setIsPaying( true );
		setErrorMessage( '' );
		const result = await stripe.confirmPayment( {
			elements,
			confirmParams: { return_url: getConfig().redirect_url || window.location.href },
			redirect: 'if_required',
		} );
		if ( result.error ) {
			setErrorMessage(
				result.error.message || __( 'There was a problem with your payment.', 'solo-booking' ),
			);
			setIsPaying( false );
			return;
		}
		onSuccess();
	};

	return (
		<form onSubmit={ handleSubmit } className="space-y-4">
			<PaymentElement />
			<div aria-live="assertive">
				{ errorMessage && <p className="text-sm font-medium text-red-700">{ errorMessage }</p> }
			</div>
			<button type="submit" disabled={ ! stripe || isPaying } className={ primaryButtonClass }>
				{ isPaying && <Spinner /> }
				{ isPaying
					? __( 'Processing…', 'solo-booking' )
					: `${ __( 'Pay', 'solo-booking' ) } ${ formatMoney( amountCents ) }` }
			</button>
		</form>
	);
}
