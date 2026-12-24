import type { DashboardBooking } from '../types';
import { MINUTES_PER_DAY, minutesBetween, minutesFrom, parseLocal, utcMs } from './time';

export const MIN_OPEN_GAP_MINUTES = 15;

export interface OpenGap {
	/** Minutes since midnight of the first booking's day. */
	start: number;
	end: number;
	minutes: number;
}

export type AgendaRow =
	| { kind: 'booking'; booking: DashboardBooking }
	| { kind: 'gap'; gap: OpenGap; date: string };

/**
 * Free time between two bookings once the first one's buffer is over, or null when it is too short to book.
 * @param previous
 * @param next
 */
export const openGapBetween = (
	previous: DashboardBooking,
	next: DashboardBooking,
): OpenGap | null => {
	const base = previous.start_local.slice( 0, 10 );
	const buffer = previous.buffer_minutes || 0;
	const start = minutesFrom( parseLocal( previous.end_local ), base ) + buffer;
	const end = minutesFrom( parseLocal( next.start_local ), base );
	const minutes = minutesBetween( previous.end_utc, next.start_utc ) - buffer;
	return minutes >= MIN_OPEN_GAP_MINUTES
		? { start: start % MINUTES_PER_DAY, end: end % MINUTES_PER_DAY, minutes }
		: null;
};

/**
 * Bookings in order, with an open-gap row between consecutive ones that leave time to book.
 * @param bookings
 */
export const withOpenGaps = ( bookings: DashboardBooking[] ): AgendaRow[] =>
	bookings.flatMap( ( booking, index ): AgendaRow[] => {
		const previous = bookings[ index - 1 ];
		const gap = previous ? openGapBetween( previous, booking ) : null;
		const row: AgendaRow = { kind: 'booking', booking };
		return gap ? [ { kind: 'gap', gap, date: booking.start_local.slice( 0, 10 ) }, row ] : [ row ];
	} );

/**
 * Today's remaining bookings: not yet started, and not the one featured above.
 * @param bookings
 * @param nowInstant
 * @param featuredId
 */
export const laterToday = (
	bookings: DashboardBooking[],
	nowInstant: number,
	featuredId?: number,
): DashboardBooking[] =>
	bookings.filter(
		booking => booking.id !== featuredId && utcMs( booking.start_utc ) > nowInstant,
	);
