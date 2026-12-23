import { __ } from '@wordpress/i18n';
import { formatMoney } from '@/lib/money';
import type { Booking } from '@/types/api';

type Status = Pick< Booking, 'status' >;
type WithPayment = Pick< Booking, 'status' | 'amount' | 'payment' >;

// Reference: design-concepts/coast-v8/schedule.js (holdsTime) and booking-editor.js.
export const holdsTime = ( booking: Status ): boolean =>
	booking.status === 'approved' || booking.status === 'pending';

export const priceLabel = ( cents: number ): string =>
	cents > 0 ? formatMoney( cents ) : __( 'Free', 'solo-booking' );

export function paymentLabel( booking: WithPayment ): string {
	const payment = booking.payment;
	if ( ! payment ) {
		return booking.amount
			? __( 'No deposit required', 'solo-booking' )
			: __( 'Free', 'solo-booking' );
	}
	const partial = payment.amount < booking.amount;
	switch ( payment.status ) {
		case 'rejected':
			return __( 'Failed', 'solo-booking' );
		case 'refunded':
			return __( 'Refunded', 'solo-booking' );
		case 'completed':
			return partial ? __( 'Deposit paid', 'solo-booking' ) : __( 'Paid', 'solo-booking' );
		default:
			if ( ! holdsTime( booking ) ) {
				return __( 'Not collected', 'solo-booking' );
			}
			return partial ? __( 'Deposit unpaid', 'solo-booking' ) : __( 'Unpaid', 'solo-booking' );
	}
}

export const methodLabel = ( method: string ): string =>
	method === 'cash' ? __( 'Cash', 'solo-booking' ) : __( 'Card', 'solo-booking' );

/**
 * Cash still owed for a booking that holds its time — including one that already took place.
 * @param booking
 */
export const canRecordCash = ( booking: WithPayment ): boolean =>
	holdsTime( booking ) &&
	booking.payment?.status === 'pending' &&
	booking.payment.method === 'cash';

export const canCancelBooking = holdsTime;

export const canDeleteBooking = ( booking: Pick< Booking, 'payment' > ): boolean =>
	booking.payment?.status !== 'completed';

/**
 * What is still due after a completed deposit; 0 otherwise.
 * @param booking
 */
export const remainingBalance = ( booking: Pick< Booking, 'amount' | 'payment' > ): number =>
	booking.payment?.status === 'completed' && booking.amount > booking.payment.amount
		? booking.amount - booking.payment.amount
		: 0;

const minutesOf = ( value: string ): number =>
	Date.parse( `${ value.replace( ' ', 'T' ) }Z` ) / 60000;

/**
 * Length of the session from its stored instants (local wall times as a fallback).
 * @param booking
 */
export const sessionMinutes = (
	booking: Pick< Booking, 'start_local' | 'end_local' | 'start_utc' | 'end_utc' >,
): number => {
	const start = booking.start_utc ?? booking.start_local;
	const end = booking.end_utc ?? booking.end_local ?? start;
	return Math.max( 0, Math.round( minutesOf( end ) - minutesOf( start ) ) );
};

/**
 * The session has not ended yet at `nowMs` (any status).
 * @param booking
 * @param nowMs
 */
export const isUpcoming = ( booking: Pick< Booking, 'end_utc' >, nowMs: number ): boolean =>
	booking.end_utc ? minutesOf( booking.end_utc ) * 60000 > nowMs : false;
