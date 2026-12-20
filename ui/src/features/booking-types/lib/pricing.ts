import { __, sprintf } from '@wordpress/i18n';
import { depositCents, formatMoney, remainingCents } from '@/lib/money';
import type { BookingType } from '@/types/api';

type Priced = Pick< BookingType, 'price' | 'deposit_type' | 'deposit_amount' >;

/**
 * The buffer the server holds after a booking: the service's own, else the global one.
 * @param own
 * @param defaultBuffer
 */
export const effectiveBuffer = ( own: number | undefined, defaultBuffer: number ): number =>
	own && own > 0 ? own : Math.max( 0, defaultBuffer );

export interface DepositBreakdown {
	price: number;
	deposit: number;
	remaining: number;
	/** Whole percent for a percent deposit, else null. */
	percent: number | null;
}

export const depositBreakdown = ( service: Priced ): DepositBreakdown => {
	const value = service.deposit_amount ?? 0;
	const deposit = depositCents( service.price, service.deposit_type ?? undefined, value );
	return {
		price: service.price,
		deposit,
		remaining: remainingCents( service.price, service.deposit_type ?? undefined, value ),
		percent: deposit > 0 && service.deposit_type === 'percent' ? value : null,
	};
};

export const depositLabel = ( service: Priced ): string => {
	const { deposit, percent } = depositBreakdown( service );
	return percent === null ? formatMoney( deposit ) : `${ percent }%`;
};

export const priceLabel = ( cents: number ): string =>
	cents ? formatMoney( cents ) : __( 'Free', 'solo-booking' );

export const bufferLabel = ( minutes: number ): string =>
	minutes
		? sprintf(
				/* translators: %d: minutes of buffer after a session */
				__( '%d min buffer', 'solo-booking' ),
				minutes,
		  )
		: __( 'No buffer', 'solo-booking' );

export const durationLabel = ( minutes: number ): string =>
	sprintf(
		/* translators: %d: minutes */
		__( '%d min', 'solo-booking' ),
		minutes,
	);

/**
 * "15 min buffer · 25% deposit"
 * @param service
 * @param defaultBuffer
 */
export const serviceMeta = (
	service: Priced & Pick< BookingType, 'buffer_time' >,
	defaultBuffer: number,
): string => {
	const parts = [ bufferLabel( effectiveBuffer( service.buffer_time, defaultBuffer ) ) ];
	if ( depositBreakdown( service ).deposit > 0 ) {
		parts.push(
			sprintf(
				/* translators: %s: deposit amount or percentage */
				__( '%s deposit', 'solo-booking' ),
				depositLabel( service ),
			),
		);
	}
	return parts.join( ' · ' );
};
