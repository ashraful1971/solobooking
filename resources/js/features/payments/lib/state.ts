import { __ } from '@wordpress/i18n';
import type { BadgeTone } from '@/components/atoms/Badge';
import type { IconName } from '@/components/atoms/Icon';
import type { PaymentMethodKey, PaymentRow, PaymentState } from '@/types/api';

export const stateLabel = ( state: PaymentState ): string =>
	( {
		completed: __( 'Paid', 'solo-booking' ),
		pending: __( 'Pending', 'solo-booking' ),
		refunded: __( 'Refunded', 'solo-booking' ),
		rejected: __( 'Failed', 'solo-booking' ),
		closed: __( 'Closed', 'solo-booking' ),
	} )[ state ];

export const stateTone = ( state: PaymentState ): BadgeTone =>
	(
		( {
			completed: 'success',
			pending: 'warning',
			refunded: 'info',
			rejected: 'danger',
			closed: 'neutral',
		} ) as const
	 )[ state ];

export const dialogTitle = ( state: PaymentState ): string =>
	( {
		completed: __( 'Payment received', 'solo-booking' ),
		pending: __( 'Awaiting payment', 'solo-booking' ),
		refunded: __( 'Payment refunded', 'solo-booking' ),
		rejected: __( 'Payment failed', 'solo-booking' ),
		closed: __( 'Payment closed', 'solo-booking' ),
	} )[ state ];

export const methodLabel = ( method: PaymentMethodKey ): string =>
	method === 'stripe' ? __( 'Card', 'solo-booking' ) : __( 'Cash', 'solo-booking' );

export const methodLongLabel = ( method: PaymentMethodKey ): string =>
	method === 'stripe' ? __( 'Card via Stripe', 'solo-booking' ) : __( 'Cash', 'solo-booking' );

export const methodIcon = ( method: PaymentMethodKey ): IconName =>
	method === 'stripe' ? 'card' : 'cash';

export const purposeLabel = ( purpose: PaymentRow[ 'purpose' ] ): string =>
	( {
		deposit: __( 'Deposit', 'solo-booking' ),
		full: __( 'Full payment', 'solo-booking' ),
		balance: __( 'Balance', 'solo-booking' ),
	} )[ purpose ];
