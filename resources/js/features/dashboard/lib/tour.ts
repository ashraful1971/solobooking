import type { DashboardBooking } from '../types';
import { withOpenGaps } from './openGaps';
import { minutesFrom, parseLocal } from './time';

export interface TourStop {
	start: number;
	end: number;
	booking?: DashboardBooking;
}

/**
 * The day as a course: every booking plus the open stretches between them.
 * @param bookings
 */
export const buildStops = ( bookings: DashboardBooking[] ): TourStop[] => {
	const sorted = [ ...bookings ].sort( ( a, b ) => a.start_utc.localeCompare( b.start_utc ) );
	return withOpenGaps( sorted ).map( row => {
		if ( row.kind === 'gap' ) {
			return { start: row.gap.start, end: row.gap.end };
		}
		const { booking } = row;
		const start = parseLocal( booking.start_local );
		return {
			start: start.minutes,
			end: minutesFrom( parseLocal( booking.end_local ), start.date ),
			booking,
		};
	} );
};

export const stopPosition = ( index: number, last: number ): number =>
	last ? ( 100 * index ) / last : 0;
