import { __ } from '@wordpress/i18n';
import type { SetupStatus } from '@/types/api';

export type SetupStepKey = 'service' | 'hours' | 'page' | 'payments';

export interface SetupStep {
	key: SetupStepKey;
	title: string;
	description: string;
	done: boolean;
	optional: boolean;
}

export const getSetupSteps = ( setup: SetupStatus ): SetupStep[] => [
	{
		key: 'service',
		title: __( 'Add a service', 'solo-booking' ),
		description: __( 'What you offer, how long it takes and what it costs.', 'solo-booking' ),
		done: setup.has_service,
		optional: false,
	},
	{
		key: 'hours',
		title: __( 'Set your hours', 'solo-booking' ),
		description: __( 'Choose the days and times clients can book.', 'solo-booking' ),
		done: setup.has_availability,
		optional: false,
	},
	{
		key: 'page',
		title: __( 'Publish your booking page', 'solo-booking' ),
		description: __( 'One click creates a page your clients can book from.', 'solo-booking' ),
		done: setup.has_booking_page,
		optional: false,
	},
	{
		key: 'payments',
		title: setup.payments_blocked
			? __( 'Choose how customers pay', 'solo-booking' )
			: __( 'Connect Stripe to take card payments', 'solo-booking' ),
		description: setup.payments_blocked
			? __(
					"Customers can't book your paid services online. Turn on cash or connect Stripe.",
					'solo-booking',
			  )
			: __( 'Optional. You can always accept cash.', 'solo-booking' ),
		done: setup.payments_ready,
		optional: ! setup.payments_blocked,
	},
];

export const isSetupComplete = ( setup: SetupStatus | undefined ): boolean =>
	! setup ||
	( setup.has_service &&
		setup.has_availability &&
		setup.has_booking_page &&
		! setup.payments_blocked );
