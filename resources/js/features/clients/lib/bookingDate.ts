import { __ } from '@wordpress/i18n';
import { addDays, formatWallDate } from '@/lib/dates';
import { formatTime } from '@/lib/format';

export type BookingDateKind = 'none' | 'today' | 'tomorrow' | 'date';

export interface BookingDateCell {
	kind: BookingDateKind;
	/** "Today", "Tomorrow" or "Dec 7" ("Dec 7, 2025" in another year); empty for none. */
	label: string;
	/** Shown under Today / Tomorrow. */
	time: string;
}

/**
 * "Dec 7", with the year only when it is not the business-local current year.
 * @param ymd
 * @param today
 */
export const clientDate = ( ymd: string, today: string ): string =>
	formatWallDate( ymd, {
		month: 'short',
		day: 'numeric',
		...( ymd.slice( 0, 4 ) !== today.slice( 0, 4 ) ? { year: 'numeric' } : {} ),
	} );

/**
 * A directory date cell. Reference: design-concepts/coast-v8/clients.js (bookingDateLabel).
 * @param startLocal Business-local `Y-m-d H:i:s`, or null.
 * @param today      Business-local `Y-m-d`.
 */
export function bookingDateCell( startLocal: string | null, today: string ): BookingDateCell {
	if ( ! startLocal ) {
		return { kind: 'none', label: '', time: '' };
	}
	const ymd = startLocal.slice( 0, 10 );
	const time = formatTime( startLocal.slice( 11, 16 ) );
	if ( ymd === today ) {
		return { kind: 'today', label: __( 'Today', 'solo-booking' ), time };
	}
	if ( ymd === addDays( today, 1 ) ) {
		return { kind: 'tomorrow', label: __( 'Tomorrow', 'solo-booking' ), time };
	}
	return { kind: 'date', label: clientDate( ymd, today ), time };
}

/**
 * "Today · 9:30 AM", "Dec 7 · 10:00 AM" for a visit row.
 * @param startLocal
 * @param today
 */
export function visitWhen( startLocal: string, today: string ): string {
	const cell = bookingDateCell( startLocal, today );
	return `${ cell.label } · ${ cell.time }`;
}
