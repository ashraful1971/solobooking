import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useRef, useState } from '@wordpress/element';
import type { ReactNode } from 'react';
import { RequestError } from '../api/client';
import { useCancelBooking, useManagedBooking } from '../api/queries';
import { paidLine } from '../flow/billing';
import { bookAgainUrl } from '../lib/manage';
import { displayTimeZone, wallTimeToInstant } from '../lib/timezone';
import type { ManagedBooking as Managed, SlotRecord } from '../types';
import Button from '../components/atoms/Button';
import Heading from '../components/molecules/Heading';
import InfoNotice from '../components/molecules/InfoNotice';
import MessageState from '../components/molecules/MessageState';
import Summary from '../components/molecules/Summary';

interface Props {
	token: string;
	hour12: boolean;
	onBack?: () => void;
	onRestart?: () => void;
}

function slotOf( booking: Managed ): SlotRecord {
	const at = ( local: string ) =>
		wallTimeToInstant( local.slice( 0, 10 ), local.slice( 11, 19 ), booking.business_tz ).getTime();
	return {
		businessDate: booking.start_local.slice( 0, 10 ),
		startTime: '',
		startMs: at( booking.start_local ),
		endMs: at( booking.end_local ),
	};
}

export default function ManageBooking( props: Props ) {
	const root = useRef< HTMLDivElement >( null );
	const query = useManagedBooking( props.token );
	const [ confirming, setConfirming ] = useState( false );
	const view = `${ query.status }:${ query.data?.status ?? '' }:${ confirming }`;

	// The manage screens swap without a step change: keep focus on the visible heading.
	useEffect( () => {
		if ( query.status !== 'pending' ) {
			root.current
				?.querySelector< HTMLElement >( '[data-step-heading]' )
				?.focus( { preventScroll: true } );
		}
	}, [ view, query.status ] );

	return (
		<div ref={ root } className="manage-view">
			<ManageView { ...props } confirming={ confirming } setConfirming={ setConfirming } />
		</div>
	);
}

function ManageView( {
	token,
	hour12,
	onBack,
	onRestart,
	confirming,
	setConfirming,
}: Props & { confirming: boolean; setConfirming: ( next: boolean ) => void } ): ReactNode {
	const query = useManagedBooking( token );
	const cancel = useCancelBooking( token );
	const restartButton = (
		<Button
			variant="primary"
			onClick={ () =>
				onRestart ? onRestart() : ( window.location.href = bookAgainUrl( window.location.href ) )
			}
		>
			{ __( 'Book another session', 'solo-booking' ) }
		</Button>
	);

	if ( query.isPending ) {
		return (
			<div className="skeleton" role="status">
				<span className="label">{ __( 'Loading your booking', 'solo-booking' ) }</span>
				<div />
				<div />
			</div>
		);
	}

	if ( query.isError || ! query.data ) {
		const missing = query.error instanceof RequestError && query.error.status === 404;
		return (
			<MessageState
				asHeading
				icon="alert"
				title={
					missing
						? __( 'We couldn’t find this booking', 'solo-booking' )
						: __( 'We couldn’t load your booking', 'solo-booking' )
				}
				text={
					missing
						? __(
								'The link may be incomplete or out of date. Check your confirmation email and try the link again.',
								'solo-booking',
						  )
						: __( 'Please refresh the page to try again.', 'solo-booking' )
				}
			>
				{ missing ? (
					restartButton
				) : (
					<Button variant="primary" onClick={ () => query.refetch() }>
						{ __( 'Try again', 'solo-booking' ) }
					</Button>
				) }
			</MessageState>
		);
	}

	const booking = query.data;
	const slot = slotOf( booking );
	const service = {
		id: booking.id,
		name: booking.service_name,
		price: booking.amount ?? 0,
		currency: booking.currency,
		duration: Math.round( ( slot.endMs - slot.startMs ) / 60000 ),
	};
	const contact = booking.business_email || booking.business_name;
	const summary = (
		<Summary
			service={ service }
			slot={ slot }
			zone={ displayTimeZone() }
			businessTz={ booking.business_tz }
			hour12={ hour12 }
		/>
	);
	const cancelError =
		cancel.error instanceof Error && cancel.error.message ? cancel.error.message : '';

	if ( booking.status === 'cancelled' ) {
		return (
			<div className="finish">
				<Heading>{ __( 'Booking cancelled', 'solo-booking' ) }</Heading>
				<p>{ __( 'We’ve let the business know and the time is free again.', 'solo-booking' ) }</p>
				{ summary }
				{ restartButton }
			</div>
		);
	}

	if ( confirming ) {
		return (
			<div className="finish">
				<Heading>{ __( 'Cancel this booking?', 'solo-booking' ) }</Heading>
				<p>{ __( 'You’ll give up this time. This action can’t be undone.', 'solo-booking' ) }</p>
				{ summary }
				{ cancelError && <InfoNotice text={ cancelError } alert /> }
				<Button
					variant="primary"
					disabled={ cancel.isPending }
					onClick={ () => setConfirming( false ) }
				>
					{ __( 'Keep booking', 'solo-booking' ) }
				</Button>
				<Button
					variant="danger"
					busy={ cancel.isPending }
					onClick={ () =>
						cancel.mutate( undefined, {
							onSuccess: () => setConfirming( false ),
						} )
					}
				>
					{ __( 'Yes, cancel booking', 'solo-booking' ) }
				</Button>
			</div>
		);
	}

	let message = __( 'You can cancel this appointment here.', 'solo-booking' );
	if ( ! booking.can_cancel ) {
		const cutoff =
			booking.cancel_cutoff_hours > 0
				? sprintf(
						/* translators: %d: hours before the appointment when online cancelling closes */
						__( 'Online cancelling closes %d hours before the appointment.', 'solo-booking' ),
						booking.cancel_cutoff_hours,
				  )
				: '';
		message = [
			cutoff,
			sprintf(
				/* translators: %s: business email or name */
				__( 'Contact %s for help with your booking.', 'solo-booking' ),
				contact,
			),
		]
			.filter( Boolean )
			.join( ' ' );
	}

	return (
		<div className="finish">
			<Heading>{ __( 'Your appointment', 'solo-booking' ) }</Heading>
			<p>{ message }</p>
			{ summary }
			<p>{ paidLine( service, booking.paid_amount ?? 0, booking.balance_due ) }</p>
			{ cancelError && <InfoNotice text={ cancelError } alert /> }
			{ booking.can_cancel && (
				<Button
					variant="danger"
					onClick={ () => {
						cancel.reset();
						setConfirming( true );
					} }
				>
					{ __( 'Cancel booking', 'solo-booking' ) }
				</Button>
			) }
			{ onBack && (
				<Button variant="back" onClick={ onBack }>
					{ __( 'Back to confirmation', 'solo-booking' ) }
				</Button>
			) }
		</div>
	);
}
