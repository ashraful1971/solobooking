import { __, sprintf } from '@wordpress/i18n';
import { businessToday, formatWallDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import type { Booking } from '@/types/api';

type Status = Pick< Booking, 'status' >;
type WithPayment = Pick<
	Booking,
	'status' | 'amount' | 'paid_amount' | 'balance_due' | 'currency' | 'payment'
>;

// Reference: design-concepts/coast-v8/schedule.js (holdsTime) and booking-editor.js.
export const holdsTime = ( booking: Status ): boolean =>
	booking.status === 'approved' || booking.status === 'pending';

export const priceLabel = ( cents: number, currency?: string ): string =>
	cents > 0 ? formatMoney( cents, currency ) : __( 'Free', 'solo-booking' );

function paymentState( booking: WithPayment ): string {
	const partial = ( booking.payment?.amount ?? booking.amount ) < booking.amount;
	if ( booking.paid_amount > 0 ) {
		// A refund does not turn a paid booking back into a deposit, so ask what is still due.
		const settled =
			booking.paid_amount >= booking.amount ||
			( holdsTime( booking ) && booking.balance_due === 0 );
		return partial && ! settled
			? __( 'Deposit paid', 'solo-booking' )
			: __( 'Paid', 'solo-booking' );
	}
	switch ( booking.payment?.status ) {
		case 'rejected':
			return __( 'Failed', 'solo-booking' );
		case 'refunded':
			return __( 'Refunded', 'solo-booking' );
		default:
			if ( ! holdsTime( booking ) ) {
				return __( 'Not collected', 'solo-booking' );
			}
			return partial ? __( 'Deposit unpaid', 'solo-booking' ) : __( 'Unpaid', 'solo-booking' );
	}
}

/**
 * What was paid so far or is asked for, e.g. "$30 · Deposit paid".
 * @param booking
 */
export function paymentLabel( booking: WithPayment ): string {
	if ( ! booking.payment ) {
		return booking.amount
			? __( 'No deposit required', 'solo-booking' )
			: __( 'Free', 'solo-booking' );
	}
	const amount = booking.paid_amount || booking.payment.amount;
	return `${ formatMoney( amount, booking.currency ) } · ${ paymentState( booking ) }`;
}

export const methodLabel = ( method: string ): string =>
	method === 'cash' ? __( 'Cash', 'solo-booking' ) : __( 'Card', 'solo-booking' );

/**
 * Cash still owed for a booking that holds its time — including one that already took place.
 * @param booking
 */
export const canRecordCash = ( booking: Pick< Booking, 'status' | 'payment' > ): boolean =>
	holdsTime( booking ) &&
	booking.payment?.status === 'pending' &&
	booking.payment.method === 'cash';

export const canCancelBooking = holdsTime;

const businessDate = ( utc: string ): string =>
	formatWallDate(
		businessToday( window.soloBooking?.business_tz, Date.parse( `${ utc.replace( ' ', 'T' ) }Z` ) ),
		{ dateStyle: 'medium' },
	);

/**
 * When and how it was booked, e.g. "Dec 3, 2026 · Booking form"; '' until that is loaded.
 * @param booking
 */
export function bookedLabel( booking: Pick< Booking, 'created_at' | 'source' > ): string {
	if ( ! booking.created_at ) {
		return '';
	}
	const date = businessDate( booking.created_at );
	return booking.source === 'admin'
		? /* translators: %s: date */ sprintf( __( '%s · Added by you', 'solo-booking' ), date )
		: /* translators: %s: date */ sprintf( __( '%s · Booking form', 'solo-booking' ), date );
}

/**
 * When and by whom it was cancelled; '' when it was not.
 * @param booking
 */
export function cancelledLabel(
	booking: Pick< Booking, 'cancelled_at' | 'cancelled_by' >,
): string {
	if ( ! booking.cancelled_at ) {
		return '';
	}
	const date = businessDate( booking.cancelled_at );
	return booking.cancelled_by === 'customer'
		? /* translators: %s: date */ sprintf( __( '%s · By the client', 'solo-booking' ), date )
		: /* translators: %s: date */ sprintf( __( '%s · By you', 'solo-booking' ), date );
}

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
