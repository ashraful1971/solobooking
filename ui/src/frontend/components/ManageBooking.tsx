import { useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { LuCheck, LuAlertCircle } from 'react-icons/lu';
import { refreshNonce } from '../lib/api';
import {
	bookAgainUrl,
	cancelManagedBooking,
	fetchManagedBooking,
	manageTimes,
} from '../lib/manage';
import { timeZoneLabel } from '../lib/timezone';
import { getConfig, type ManagedBooking } from '../types';
import { primaryButtonClass } from './fields';
import Spinner from './Spinner';

type View =
	| { kind: 'loading' }
	| { kind: 'missing' }
	| { kind: 'error' }
	| { kind: 'ready'; booking: ManagedBooking }
	| { kind: 'cancelled'; booking: ManagedBooking };

const linkClass =
	'inline-flex min-h-11 items-center justify-center rounded-lg px-3 text-sm font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900';

const secondaryButtonClass =
	'inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-base font-semibold text-zinc-900 hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

const dangerButtonClass =
	'inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-red-700 px-4 text-base font-semibold text-white hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

export default function ManageBooking( { token }: { token: string } ) {
	const [ view, setView ] = useState< View >( { kind: 'loading' } );
	const [ confirming, setConfirming ] = useState( false );
	const [ isCancelling, setIsCancelling ] = useState( false );
	const [ cancelError, setCancelError ] = useState( '' );
	const heading = useRef< HTMLHeadingElement >( null );
	const bookAgain = bookAgainUrl( window.location.href );

	useEffect( () => {
		let cancelled = false;
		refreshNonce();
		fetchManagedBooking( token ).then( result => {
			if ( cancelled ) {
				return;
			}
			if ( result.ok && result.data ) {
				setView( { kind: 'ready', booking: result.data } );
			} else {
				setView( { kind: result.status === 404 ? 'missing' : 'error' } );
			}
		} );
		return () => {
			cancelled = true;
		};
	}, [ token ] );

	useEffect( () => {
		if ( view.kind !== 'loading' ) {
			heading.current?.focus();
		}
	}, [ view.kind ] );

	const cancel = async ( booking: ManagedBooking ) => {
		setIsCancelling( true );
		setCancelError( '' );
		const result = await cancelManagedBooking( token );
		setIsCancelling( false );
		if ( result.ok ) {
			setConfirming( false );
			setView( { kind: 'cancelled', booking } );
			return;
		}
		setCancelError(
			result.message || __( 'We could not cancel your booking. Please try again.', 'solo-booking' ),
		);
	};

	if ( view.kind === 'loading' ) {
		return (
			<div className="flex justify-center py-8 text-zinc-700" role="status">
				<Spinner className="h-7 w-7" />
				<span className="sr-only">{ __( 'Loading your booking', 'solo-booking' ) }</span>
			</div>
		);
	}

	if ( view.kind === 'missing' || view.kind === 'error' ) {
		return (
			<div className="space-y-3 text-center">
				<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
					<LuAlertCircle className="h-6 w-6" aria-hidden="true" />
				</div>
				<h2 ref={ heading } tabIndex={ -1 } className="text-xl font-semibold focus:outline-none">
					{ view.kind === 'missing'
						? __( "We couldn't find this booking", 'solo-booking' )
						: __( "We couldn't load your booking", 'solo-booking' ) }
				</h2>
				<p className="text-zinc-700">
					{ view.kind === 'missing'
						? __(
								'The link may be incomplete or out of date. Check your confirmation email and try the link again.',
								'solo-booking',
						  )
						: __( 'Please refresh the page to try again.', 'solo-booking' ) }
				</p>
				<a href={ bookAgain } className={ linkClass }>
					{ __( 'Book an appointment', 'solo-booking' ) }
				</a>
			</div>
		);
	}

	const { booking } = view;
	const isCancelled = view.kind === 'cancelled';
	const status = isCancelled ? 'cancelled' : booking.status;
	const times = manageTimes( booking, getConfig().timezone_mode );
	const contact = [ booking.business_name, booking.business_email ].filter( Boolean ).join( ' · ' );

	const getHeading = (): string => {
		if ( isCancelled ) {
			return __( 'Your booking is cancelled', 'solo-booking' );
		}
		return status === 'cancelled'
			? __( 'This booking was cancelled', 'solo-booking' )
			: __( 'Your booking', 'solo-booking' );
	};

	let notice = '';
	if ( ! isCancelled && status !== 'cancelled' && ! booking.can_cancel ) {
		notice =
			booking.cancel_cutoff_hours > 0
				? sprintf(
						/* translators: %d: hours before the appointment when online cancelling closes */
						__( 'Online cancelling closes %d hours before the appointment.', 'solo-booking' ),
						booking.cancel_cutoff_hours,
				  )
				: __( 'This appointment can no longer be cancelled online.', 'solo-booking' );
	}

	return (
		<div className="space-y-5">
			<div className="space-y-3 text-center">
				<div
					className={ `mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
						isCancelled ? 'bg-green-100 text-green-700' : 'bg-zinc-100 text-zinc-700'
					}` }
				>
					<LuCheck className="h-6 w-6" aria-hidden="true" />
				</div>
				<h2 ref={ heading } tabIndex={ -1 } className="text-xl font-semibold focus:outline-none">
					{ getHeading() }
				</h2>
				{ isCancelled && (
					<p className="text-zinc-700">
						{ __( "We've let the business know and the time is free again.", 'solo-booking' ) }
					</p>
				) }
			</div>

			<div className="rounded-lg bg-zinc-100 px-3 py-3 text-sm">
				<p className="font-semibold text-zinc-900">{ booking.service_name }</p>
				<p className="text-zinc-700">{ times.day }</p>
				<p className="text-zinc-700">
					{ times.primary.range } · { timeZoneLabel( times.primary.zone ) }
				</p>
				{ times.secondary && (
					<p className="mt-1 text-zinc-600">
						{ sprintf(
							/* translators: 1: date and time range, 2: timezone label */
							__( 'That is %1$s in %2$s.', 'solo-booking' ),
							times.secondary.range,
							timeZoneLabel( times.secondary.zone ),
						) }
					</p>
				) }
			</div>

			{ ! isCancelled && status !== 'cancelled' && booking.can_cancel && ! confirming && (
				<button
					type="button"
					className={ secondaryButtonClass }
					onClick={ () => setConfirming( true ) }
				>
					{ __( 'Cancel booking', 'solo-booking' ) }
				</button>
			) }

			{ confirming && (
				<div
					role="alertdialog"
					aria-labelledby="sb-cancel-title"
					className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-3"
				>
					<p id="sb-cancel-title" className="text-sm font-semibold text-red-900">
						{ __( 'Cancel this appointment? This cannot be undone.', 'solo-booking' ) }
					</p>
					<div aria-live="assertive">
						{ cancelError && <p className="text-sm font-medium text-red-700">{ cancelError }</p> }
					</div>
					<button
						type="button"
						disabled={ isCancelling }
						className={ dangerButtonClass }
						onClick={ () => cancel( booking ) }
					>
						{ isCancelling && <Spinner /> }
						{ __( 'Yes, cancel it', 'solo-booking' ) }
					</button>
					<button
						type="button"
						disabled={ isCancelling }
						className={ secondaryButtonClass }
						onClick={ () => setConfirming( false ) }
					>
						{ __( 'Keep my booking', 'solo-booking' ) }
					</button>
				</div>
			) }

			{ notice && (
				<p className="text-sm text-zinc-700">
					{ notice }{ ' ' }
					{ contact &&
						sprintf(
							/* translators: %s: business name and email */
							__( 'Please contact %s.', 'solo-booking' ),
							contact,
						) }
				</p>
			) }

			{ ( isCancelled || status === 'cancelled' || ! booking.can_cancel ) && (
				<div className="text-center">
					<a href={ bookAgain } className={ primaryButtonClass }>
						{ __( 'Book another time', 'solo-booking' ) }
					</a>
				</div>
			) }
		</div>
	);
}
