import { __ } from '@wordpress/i18n';
import type { SetupStatus } from '../types';

export type ReturnStep = 'service' | 'hours' | 'payments';

const STEPS: readonly string[] = [ 'service', 'hours', 'payments' ];

/**
 * The `step` URL param, or null for anything unknown.
 * @param value
 */
export const parseStep = ( value: string | null | undefined ): ReturnStep | null =>
	value && STEPS.includes( value ) ? ( value as ReturnStep ) : null;

export const isStepComplete = (
	step: ReturnStep,
	setup: Pick< SetupStatus, 'has_service' | 'has_availability' | 'payments_blocked' >,
): boolean => {
	if ( step === 'service' ) {
		return setup.has_service;
	}
	return step === 'hours' ? setup.has_availability : ! setup.payments_blocked;
};

// Reference: design-concepts/coast-v8/admin.js (guided bar, returnToSetup).
export const returnHint = ( step: ReturnStep, incomplete: boolean ): string => {
	if ( step === 'service' ) {
		return incomplete
			? __( 'Make a service active to complete this step.', 'solo-booking' )
			: __( 'Add an active service to continue.', 'solo-booking' );
	}
	if ( step === 'hours' ) {
		return incomplete
			? __( 'Turn on at least one day to complete this step.', 'solo-booking' )
			: __( 'Save your regular working hours to continue.', 'solo-booking' );
	}
	return incomplete
		? __( 'Choose cash or set up Stripe to continue.', 'solo-booking' )
		: __( 'Enable a payment method to continue.', 'solo-booking' );
};
