import { __ } from '@wordpress/i18n';
import { addDays, formatWallDate } from '@/lib/dates';
import type { Booking } from '@/types/api';

export interface DayGroup {
	date: string;
	bookings: Booking[];
}

/**
 * Consecutive bookings on the same business-local day share one heading (list order is kept).
 * @param bookings
 */
export function groupByDay( bookings: Booking[] ): DayGroup[] {
	const groups: DayGroup[] = [];
	for ( const booking of bookings ) {
		const date = booking.start_local.slice( 0, 10 );
		const last = groups[ groups.length - 1 ];
		if ( last?.date === date ) {
			last.bookings.push( booking );
		} else {
			groups.push( { date, bookings: [ booking ] } );
		}
	}
	return groups;
}

// Reference: design-concepts/coast-v8/bookings.js (renderList date headings).
export function dayHeading( date: string, today: string ): { title: string; sub: string } {
	let title: string;
	if ( date === today ) {
		title = __( 'Today', 'solo-booking' );
	} else if ( date === addDays( today, 1 ) ) {
		title = __( 'Tomorrow', 'solo-booking' );
	} else if ( date === addDays( today, -1 ) ) {
		title = __( 'Yesterday', 'solo-booking' );
	} else {
		title = formatWallDate( date, { weekday: 'long' } );
	}
	const sameYear = date.slice( 0, 4 ) === today.slice( 0, 4 );
	return {
		title,
		sub: formatWallDate( date, {
			month: 'short',
			day: 'numeric',
			...( sameYear ? {} : { year: 'numeric' } ),
		} ),
	};
}
