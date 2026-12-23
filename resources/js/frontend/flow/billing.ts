import { __, sprintf } from '@wordpress/i18n';
import { depositCents } from '@/lib/money';
import type { PaymentChoice, ServiceOption } from '../types';
import { money } from './format';

/** Stripe's smallest charge, in minor units; mirrors PaymentSettings::MIN_CARD_CHARGE. */
export const MIN_CARD_CHARGE = 50;

export function payableCents( service: ServiceOption ): number {
	return Math.min(
		service.price,
		depositCents( service.price, service.deposit_type, service.deposit_amount ?? 0 ),
	);
}

/**
 * Methods the visitor chooses from: none when nothing is due now.
 * @param service
 * @param available
 */
export function offeredMethods(
	service: ServiceOption,
	available: PaymentChoice[],
): PaymentChoice[] {
	const due = payableCents( service );
	if ( due <= 0 ) {
		return [];
	}
	// The server refuses a card charge below Stripe's minimum, so it is never offered.
	return due < MIN_CARD_CHARGE ? available.filter( method => method !== 'stripe' ) : available;
}

/**
 * True when payment is due but no method can take it.
 * @param service
 * @param available
 */
export function paymentBlocked( service: ServiceOption, available: PaymentChoice[] ): boolean {
	return payableCents( service ) > 0 && offeredMethods( service, available ).length === 0;
}

export function billText( service: ServiceOption, method: PaymentChoice | '' ): string {
	if ( ! service.price ) {
		return __( 'No payment needed', 'solo-booking' );
	}
	const due = payableCents( service );
	if ( method === 'stripe' && due < service.price ) {
		return sprintf(
			/* translators: 1: amount paid now, 2: amount left for the appointment */
			__( '%1$s now · %2$s at your appointment', 'solo-booking' ),
			money( due ),
			money( service.price - due ),
		);
	}
	if ( method === 'stripe' ) {
		/* translators: %s: amount paid now */
		return sprintf( __( '%s now', 'solo-booking' ), money( service.price ) );
	}
	/* translators: %s: amount paid at the appointment */
	return sprintf( __( '%s at your appointment', 'solo-booking' ), money( service.price ) );
}

export function submitLabel( service: ServiceOption, method: PaymentChoice | '' ): string {
	return method === 'stripe' && payableCents( service ) > 0
		? __( 'Continue to payment', 'solo-booking' )
		: __( 'Confirm booking', 'solo-booking' );
}

/**
 * The payment line under a confirmation, from what the server says was paid.
 * @param service
 * @param paid
 * @param left
 */
export function paidLine(
	service: Pick< ServiceOption, 'price' | 'currency' >,
	paid: number,
	left: number = service.price - paid,
): string {
	if ( paid > 0 ) {
		return left > 0
			? sprintf(
					/* translators: 1: amount paid, 2: amount left */
					__( '%1$s paid · %2$s left', 'solo-booking' ),
					money( paid, service.currency ),
					money( left, service.currency ),
			  )
			: /* translators: %s: amount paid */
			  sprintf( __( '%s paid', 'solo-booking' ), money( paid, service.currency ) );
	}
	if ( ! service.price ) {
		return __( 'No payment needed', 'solo-booking' );
	}
	return sprintf(
		/* translators: %s: amount paid at the appointment */
		__( '%s at your appointment', 'solo-booking' ),
		money( service.price, service.currency ),
	);
}
