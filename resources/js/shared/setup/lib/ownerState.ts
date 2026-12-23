import { __, sprintf } from '@wordpress/i18n';
import type { SetupStatus } from '../types';

export type StepKey = 'service' | 'hours' | 'payments' | 'publish';

export interface SetupStep {
	key: StepKey;
	done: boolean;
	/** Publish stays locked until every earlier step is done. */
	enabled: boolean;
}

export type OwnerKind = 'setup' | 'first_booking' | 'established' | 'incomplete_with_bookings';

export interface OwnerState {
	kind: OwnerKind;
	steps: SetupStep[];
	doneCount: number;
	total: number;
	nextStep: StepKey | null;
	complete: boolean;
	/** The owner has nothing to run yet: the dashboard shows onboarding instead of the schedule. */
	firstRun: boolean;
}

type Flags = Pick<
	SetupStatus,
	'has_service' | 'has_availability' | 'has_booking_page' | 'has_bookings' | 'payments_blocked'
>;

/**
 * Where the owner stands, from the complete setup dataset only. Today's bookings and any list
 * filter are deliberately not inputs: a quiet day must never look like a new business.
 * @param setup
 */
export const deriveOwnerState = ( setup: Flags ): OwnerState => {
	const complete =
		setup.has_service &&
		setup.has_availability &&
		setup.has_booking_page &&
		! setup.payments_blocked;

	const ready = setup.has_service && setup.has_availability && ! setup.payments_blocked;
	const steps: SetupStep[] = [
		{ key: 'service', done: setup.has_service, enabled: true },
		{ key: 'hours', done: setup.has_availability, enabled: true },
		...( setup.payments_blocked
			? [ { key: 'payments' as const, done: false, enabled: true } ]
			: [] ),
		{ key: 'publish', done: setup.has_booking_page, enabled: ready || setup.has_booking_page },
	];

	let kind: OwnerKind;
	if ( setup.has_bookings ) {
		kind = complete ? 'established' : 'incomplete_with_bookings';
	} else {
		kind = complete ? 'first_booking' : 'setup';
	}

	return {
		kind,
		steps,
		doneCount: steps.filter( step => step.done ).length,
		total: steps.length,
		nextStep: steps.find( step => ! step.done )?.key ?? null,
		complete,
		firstRun: kind === 'setup' || kind === 'first_booking',
	};
};

export const firstNameOf = ( name: string ): string => name.trim().split( /\s+/ )[ 0 ] ?? '';

export interface FirstRunHeader {
	title: string;
	summary: string;
}

export const firstRunHeader = ( kind: OwnerKind, ownerName: string ): FirstRunHeader | null => {
	if ( kind !== 'setup' && kind !== 'first_booking' ) {
		return null;
	}
	const first = firstNameOf( ownerName );
	return {
		title: first
			? /* translators: %s: the owner's first name */
			  sprintf( __( 'Welcome, %s', 'solo-booking' ), first )
			: __( 'Welcome', 'solo-booking' ),
		summary:
			kind === 'setup'
				? __( 'Set up Solo Booking', 'solo-booking' )
				: __( 'Your booking page is ready', 'solo-booking' ),
	};
};
