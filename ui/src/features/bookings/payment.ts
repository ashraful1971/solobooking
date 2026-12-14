import { __ } from '@wordpress/i18n';
import type { Booking, BookingPayment } from '@/types/api';

export type PaymentTone = 'paid' | 'unpaid' | 'neutral';

export interface PaymentDisplay {
	label: string;
	tone: PaymentTone;
}

const methodLabel = ( method: string ): string =>
	method === 'stripe' ? __( 'Card', 'solo-booking' ) : __( 'Cash', 'solo-booking' );

export function paymentDisplay( payment: BookingPayment | null | undefined ): PaymentDisplay {
	if ( ! payment ) {
		return { label: __( 'No payment due', 'solo-booking' ), tone: 'neutral' };
	}
	switch ( payment.status ) {
		case 'completed':
			return { label: __( 'Paid', 'solo-booking' ), tone: 'paid' };
		case 'pending':
			return { label: __( 'Unpaid', 'solo-booking' ), tone: 'unpaid' };
		case 'refunded':
			return { label: __( 'Refunded', 'solo-booking' ), tone: 'neutral' };
		default:
			return { label: __( 'Payment failed', 'solo-booking' ), tone: 'neutral' };
	}
}

export const paymentMethodLabel = methodLabel;

export const canMarkPaid = ( booking: Pick< Booking, 'status' | 'payment' > ): boolean =>
	booking.payment?.status === 'pending' &&
	booking.status !== 'cancelled' &&
	booking.status !== 'rejected' &&
	booking.status !== 'expired';

export const canDeleteBooking = ( booking: Pick< Booking, 'payment' > ): boolean =>
	booking.payment?.status !== 'completed';

// Slots are "HH:MM-HH:MM"; the create endpoint wants only the start.
export const slotStart = ( slot: string ): string => slot.split( '-' )[ 0 ];
