import { __, _n, sprintf } from '@wordpress/i18n';
import type { SetupStatus } from '../types';
import type { StepKey } from './ownerState';

export const SETTINGS_BOOKING_FORM = '/settings?tab=booking-form';
export const NEW_BOOKING_ROUTE = '/bookings?new=1';

/** Where a step is done. Publish opens a dialog instead of a route. */
export const STEP_ROUTES: Record< Exclude< StepKey, 'publish' >, string > = {
	service: '/booking_types?step=service',
	hours: '/settings?tab=availability&step=hours',
	payments: '/settings?tab=payments&step=payments',
};

export interface StepCopy {
	title: string;
	description: string;
	action: string;
}

// Reference: design-concepts/coast-v8/admin.js (openingSteps).
export const stepCopy = ( key: StepKey, setup: SetupStatus ): StepCopy => {
	switch ( key ) {
		case 'service': {
			const { active_count: active, total_count: total, preview } = setup.services;
			const first = preview[ 0 ]?.name ?? '';
			let description = __(
				'Give clients a choice of what to book, how long it takes and what it costs.',
				'solo-booking',
			);
			if ( setup.has_service ) {
				description =
					active > 1
						? sprintf(
								/* translators: 1: number of active services, 2: the first service's name */
								__( '%1$d active · %2$s and more', 'solo-booking' ),
								active,
								first,
						  )
						: sprintf(
								/* translators: 1: number of active services, 2: the service's name */
								__( '%1$d active · %2$s', 'solo-booking' ),
								active,
								first,
						  );
			}
			return {
				title: __( 'Add a service', 'solo-booking' ),
				description,
				action:
					total > 0 ? __( 'View services', 'solo-booking' ) : __( 'Add service', 'solo-booking' ),
			};
		}
		case 'hours':
			return {
				title: __( 'Set your hours', 'solo-booking' ),
				description: setup.has_availability
					? sprintf(
							/* translators: 1: number of days, 2: time zone name */
							__( '%1$s · %2$s', 'solo-booking' ),
							sprintf(
								/* translators: %d: number of days */
								_n( '%d day a week', '%d days a week', setup.hours.weekdays, 'solo-booking' ),
								setup.hours.weekdays,
							),
							setup.hours.timezone.replace( /_/g, ' ' ),
					  )
					: __( 'Choose the days and times you’re available.', 'solo-booking' ),
				action: __( 'Set hours', 'solo-booking' ),
			};
		case 'payments':
			return {
				title: __( 'Choose a payment method', 'solo-booking' ),
				description: __(
					'Your services require a deposit. Accept cash or set up Stripe to take bookings.',
					'solo-booking',
				),
				action: __( 'Set up payments', 'solo-booking' ),
			};
		default:
			return {
				title: __( 'Publish your booking page', 'solo-booking' ),
				description: setup.has_booking_page
					? __( 'Your booking page is published.', 'solo-booking' )
					: __( 'Create a WordPress page you can share with clients.', 'solo-booking' ),
				action: __( 'Review page', 'solo-booking' ),
			};
	}
};

export const paymentStatusText = ( setup: SetupStatus ): { text: string; action: string } => {
	if ( setup.payments_ready ) {
		return {
			text: __( 'Card payments enabled', 'solo-booking' ),
			action: __( 'Manage payments', 'solo-booking' ),
		};
	}
	return {
		text: setup.accepts_cash
			? __( 'Cash payments enabled', 'solo-booking' )
			: __( 'Only free bookings are available', 'solo-booking' ),
		action: __( 'Set up Stripe', 'solo-booking' ),
	};
};

export const progressText = ( done: number, total: number ): string =>
	sprintf(
		/* translators: 1: steps done, 2: total steps */
		_n( '%1$d of %2$d step complete', '%1$d of %2$d steps complete', total, 'solo-booking' ),
		done,
		total,
	);

// Reference: design-concepts/coast-v8/admin.js (renderAdmin → #setup-warning).
export const warningText = ( key: StepKey ): string => {
	const reason = {
		service: __( 'Add an active service', 'solo-booking' ),
		hours: __( 'Set your booking hours', 'solo-booking' ),
		payments: __( 'Choose a payment method', 'solo-booking' ),
		publish: __( 'Publish your booking page', 'solo-booking' ),
	}[ key ];
	return sprintf(
		/* translators: %s: what is missing, e.g. "Add an active service" */
		__( '%s so clients can book online.', 'solo-booking' ),
		reason,
	);
};
