import { __, _n, sprintf } from '@wordpress/i18n';
import { formatDate, formatDuration } from '@/lib/format';
import type { DashboardBooking } from '../types';
import { dayDiff, minutesBetween, noonOf, type Clock } from './time';

export type HeroState = 'later' | 'soon' | 'imminent' | 'active';

export interface Hero {
	booking: DashboardBooking;
	state: HeroState;
	active: boolean;
	startsIn: number;
	minutesLeft: number;
	dayOffset: number;
}

const IMMINENT_MINUTES = 10;
const SOON_MINUTES = 30;

/**
 * The first confirmed booking that has not finished yet. Pending bookings are never featured —
 * they live in "Needs attention".
 * @param bookings
 * @param now
 */
export const selectHero = ( bookings: DashboardBooking[], now: Clock ): Hero | null => {
	const nowUtc = new Date( now.instant ).toISOString().slice( 0, 19 ).replace( 'T', ' ' );
	const sorted = [ ...bookings ].sort( ( a, b ) => a.start_utc.localeCompare( b.start_utc ) );
	for ( const booking of sorted ) {
		if ( booking.status === 'pending' ) {
			continue;
		}
		const minutesLeft = minutesBetween( nowUtc, booking.end_utc );
		if ( minutesLeft <= 0 ) {
			continue;
		}
		const startsIn = minutesBetween( nowUtc, booking.start_utc );
		const active = startsIn <= 0;
		let state: HeroState = 'later';
		if ( active ) {
			state = 'active';
		} else if ( startsIn < IMMINENT_MINUTES ) {
			state = 'imminent';
		} else if ( startsIn <= SOON_MINUTES ) {
			state = 'soon';
		}
		return {
			booking,
			state,
			active,
			startsIn: Math.max( 0, startsIn ),
			minutesLeft,
			dayOffset: dayDiff( booking.start_local.slice( 0, 10 ), now.date ),
		};
	}
	return null;
};

export const heroLabel = ( hero: Hero ): string =>
	hero.active ? __( 'In progress', 'solo-booking' ) : __( 'Up next', 'solo-booking' );

export const heroCountdown = ( hero: Hero ): string => {
	if ( hero.active ) {
		return sprintf(
			/* translators: %d: minutes left in the running appointment */
			_n( '%d min left', '%d min left', hero.minutesLeft, 'solo-booking' ),
			hero.minutesLeft,
		);
	}
	if ( hero.dayOffset === 1 ) {
		return __( 'tomorrow', 'solo-booking' );
	}
	if ( hero.dayOffset > 1 ) {
		return sprintf(
			/* translators: %s: a date such as "Thu, Dec 17" */
			__( 'on %s', 'solo-booking' ),
			formatDate( noonOf( hero.booking.start_local.slice( 0, 10 ) ), {
				weekday: 'short',
				month: 'short',
				day: 'numeric',
			} ),
		);
	}
	return sprintf(
		/* translators: %s: time until the appointment, e.g. "25m" or "2h 15m" */
		__( 'in %s', 'solo-booking' ),
		formatDuration( hero.startsIn ),
	);
};
