import { __ } from '@wordpress/i18n';
import type { VisitorConfig } from '../config';
import type { DesignSpec } from '../designs/types';
import type { BookingFlow } from '../hooks/useBookingFlow';
import { payableCents } from '../flow/billing';
import { money, priceLabel } from '../flow/format';
import Heading from '../components/molecules/Heading';
import StripeCheckout from '../components/organisms/StripeCheckout';

export default function CardView( {
	design,
	flow,
	config,
}: {
	design: DesignSpec;
	flow: BookingFlow;
	config: VisitorConfig;
} ) {
	const { state, service } = flow;
	if ( ! service || ! state.booking?.client_secret ) {
		return null;
	}
	const due = payableCents( service );
	return (
		<>
			<div className="section">
				<Heading>{ __( 'Pay by card', 'solo-booking' ) }</Heading>
			</div>
			<div className="checkout">
				<p>
					{ state.fields.name } · { state.fields.email }
				</p>
				<div className="line">
					<span>{ __( 'Service total', 'solo-booking' ) }</span>
					<b>{ priceLabel( service.price ) }</b>
				</div>
				{ service.price - due > 0 && (
					<div className="line">
						<span>{ __( 'Due at your appointment', 'solo-booking' ) }</span>
						<b>{ money( service.price - due ) }</b>
					</div>
				) }
				<div className="line">
					<strong>{ __( 'Due now', 'solo-booking' ) }</strong>
					<strong>{ money( due ) }</strong>
				</div>
			</div>
			<StripeCheckout
				clientSecret={ state.booking.client_secret }
				amountCents={ due }
				accent={ design.accent }
				stripeKey={ config.stripeKey }
				confirming={ state.step === 'confirming' }
				onPaid={ flow.paid }
				onClosed={ flow.checkoutClosed }
				onLeave={ flow.leaveCheckout }
			/>
		</>
	);
}
