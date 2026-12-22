import { __, sprintf } from '@wordpress/i18n';
import type { VisitorConfig } from '../config';
import type { BookingFlow } from '../hooks/useBookingFlow';
import { payableCents, paidLine } from '../flow/billing';
import { buildIcs } from '../flow/ics';
import Button from '../components/atoms/Button';
import Icon from '../components/atoms/Icon';
import Heading from '../components/molecules/Heading';
import Summary from '../components/molecules/Summary';

interface Props {
	flow: BookingFlow;
	config: VisitorConfig;
	onManage: () => void;
}

function download( text: string ) {
	const link = document.createElement( 'a' );
	link.href = URL.createObjectURL( new Blob( [ text ], { type: 'text/calendar;charset=utf-8' } ) );
	link.download = 'appointment.ics';
	link.click();
	setTimeout( () => URL.revokeObjectURL( link.href ), 1000 );
}

export default function ConfirmationScreen( { flow, config, onManage }: Props ) {
	const { state, service, dispatch } = flow;
	const booking = state.booking;
	if ( ! service || ! booking ) {
		return null;
	}
	const restart = () => dispatch( { type: 'RESTART' } );
	const method = flow.methods.length ? state.method : '';
	const summary = (
		<Summary
			service={ service }
			slot={ state.slot }
			zone={ state.zone }
			businessTz={ config.businessTz }
			hour12={ state.hour12 }
		/>
	);

	if ( state.step === 'failed' ) {
		return (
			<div className="finish">
				<Heading>{ __( 'We couldn’t confirm your booking', 'solo-booking' ) }</Heading>
				<p>
					{ state.method === 'stripe'
						? sprintf(
								/* translators: %s: business email or name */
								__(
									'Your time could not be held, but your card may already have been charged. Please contact %s before booking again so they can confirm your appointment or refund you.',
									'solo-booking',
								),
								config.businessEmail || config.businessName,
						  )
						: sprintf(
								/* translators: %s: business email or name */
								__(
									'Your time could not be held. Please contact %s to arrange your appointment.',
									'solo-booking',
								),
								config.businessEmail || config.businessName,
						  ) }
				</p>
				<Button variant="back" onClick={ restart }>
					{ __( 'Book another', 'solo-booking' ) }
				</Button>
			</div>
		);
	}

	if ( state.step === 'processing' ) {
		return (
			<div className="finish">
				<Heading>{ __( 'Payment received', 'solo-booking' ) }</Heading>
				<p>
					{ __(
						'Your payment is being processed. You’ll get a confirmation email shortly.',
						'solo-booking',
					) }
				</p>
				{ summary }
				<Button variant="back" onClick={ restart }>
					{ __( 'Book another', 'solo-booking' ) }
				</Button>
			</div>
		);
	}

	const addToCalendar = () =>
		download(
			buildIcs( {
				id: booking.booking_id,
				host: window.location.hostname,
				service: service.name,
				business: config.businessName,
				startUtc: booking.start_utc,
				endUtc: booking.end_utc,
				now: new Date(),
			} ),
		);

	return (
		<div className="finish">
			<div className="tick">
				<Icon name="check" />
			</div>
			<Heading>{ __( 'You’re booked!', 'solo-booking' ) }</Heading>
			<p>
				{ config.successMessage || __( 'Thank you! Your booking is confirmed.', 'solo-booking' ) }
			</p>
			{ summary }
			<p>{ paidLine( service, method, method === 'stripe' ? payableCents( service ) : 0 ) }</p>
			<Button variant="primary" onClick={ addToCalendar }>
				{ __( 'Add to calendar', 'solo-booking' ) }
				<Icon name="download" />
			</Button>
			<div className="line">
				<Button variant="back" onClick={ restart }>
					{ __( 'Book another', 'solo-booking' ) }
				</Button>
				{ booking.manage_token && (
					<Button variant="back" onClick={ onManage }>
						{ __( 'Manage booking', 'solo-booking' ) }
					</Button>
				) }
			</div>
		</div>
	);
}
