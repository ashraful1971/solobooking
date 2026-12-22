import { __, _n, sprintf } from '@wordpress/i18n';
import { addDays, wallDate } from '@/lib/dates';
import { formatDuration, formatTime, siteLocale } from '@/lib/format';
import type { ScheduleBooking, WeekSchedule } from '@/types/api';

export interface Scale {
	start: number;
	end: number;
}

export interface Block {
	id: number;
	kind: 'approved' | 'pending' | 'buffer';
	start: number;
	width: number;
}

const DEFAULT_START = 9 * 60;
const DEFAULT_END = 17 * 60;

export const clockMinutes = ( time: string ): number => {
	const [ hours, minutes ] = time.split( ':' ).map( Number );
	return hours * 60 + ( minutes || 0 );
};

const startOf = ( booking: ScheduleBooking ) => clockMinutes( booking.start_local.slice( 11, 16 ) );

/**
 * The first day of the week holding `date`; `startOfWeek` is WordPress's 0 (Sunday) … 6.
 * @param date
 * @param startOfWeek
 */
export function weekOf( date: string, startOfWeek: number ): string {
	const back = ( wallDate( date ).getDay() - startOfWeek + 7 ) % 7;
	return addDays( date, -back );
}

export const weekDays = ( weekStart: string ): string[] =>
	Array.from( { length: 7 }, ( _, i ) => addDays( weekStart, i ) );

/**
 * Whole hours covering 9 AM–5 PM, widened to every working window and session of the week,
 * capped at midnight. Reference: design-concepts/coast-v8/bookings.js (renderWeek).
 * @param days
 * @param bookings
 */
export function timelineScale( days: WeekSchedule[ 'days' ], bookings: ScheduleBooking[] ): Scale {
	const windows = days.flatMap( day => day.windows );
	const starts = [
		DEFAULT_START,
		...windows.map( ( [ from ] ) => clockMinutes( from ) ),
		...bookings.map( startOf ),
	];
	const ends = [
		DEFAULT_END,
		...windows.map( ( [ , to ] ) => clockMinutes( to ) ),
		...bookings.map( booking => startOf( booking ) + booking.duration_minutes ),
	];
	return {
		start: Math.floor( Math.min( ...starts ) / 60 ) * 60,
		end: Math.min( 1440, Math.ceil( Math.max( ...ends ) / 60 ) * 60 ),
	};
}

/**
 * Session and buffer blocks of one day as percentages of the rail; the buffer never overflows it.
 * @param bookings
 * @param scale
 */
export function blocksFor( bookings: ScheduleBooking[], scale: Scale ): Block[] {
	const span = scale.end - scale.start;
	const percent = ( minutes: number ) => ( minutes * 100 ) / span;
	return bookings.flatMap( booking => {
		const start = Math.max( 0, startOf( booking ) - scale.start );
		const length = Math.min( booking.duration_minutes, span - start );
		const kind = booking.status === 'pending' ? 'pending' : 'approved';
		const blocks: Block[] = [
			{ id: booking.id, kind, start: percent( start ), width: percent( Math.max( 0, length ) ) },
		];
		const bufferStart = start + length;
		const buffer = Math.min( booking.buffer_minutes, span - bufferStart );
		if ( buffer > 0 ) {
			blocks.push( {
				id: booking.id,
				kind: 'buffer',
				start: percent( bufferStart ),
				width: percent( buffer ),
			} );
		}
		return blocks;
	} );
}

export const axisLabels = ( scale: Scale ): number[] => [
	scale.start,
	( scale.start + scale.end ) / 2,
	scale.end,
];

export function weekTitle( weekStart: string, thisWeek: string ): string {
	if ( weekStart === thisWeek ) {
		return __( 'This week', 'solo-booking' );
	}
	if ( weekStart === addDays( thisWeek, 7 ) ) {
		return __( 'Next week', 'solo-booking' );
	}
	if ( weekStart === addDays( thisWeek, -7 ) ) {
		return __( 'Last week', 'solo-booking' );
	}
	return __( 'Your week', 'solo-booking' );
}

export const bookingCount = ( count: number ): string =>
	sprintf(
		/* translators: %d: number of bookings */
		_n( '%d booking', '%d bookings', count, 'solo-booking' ),
		count,
	);

export function weekTotal( bookings: ScheduleBooking[] ): string {
	const minutes = bookings.reduce( ( total, booking ) => total + booking.duration_minutes, 0 );
	return `${ bookingCount( bookings.length ) } · ${ formatDuration( minutes ) }`;
}

/**
 * "Dec 14 – 20, 2026"
 * @param weekStart
 */
export const weekRange = ( weekStart: string ): string =>
	(
		new Intl.DateTimeFormat( siteLocale(), {
			month: 'short',
			day: 'numeric',
			year: 'numeric',
		} ) as Intl.DateTimeFormat & { formatRange: ( from: Date, to: Date ) => string }
	 ).formatRange( wallDate( weekStart ), wallDate( addDays( weekStart, 6 ) ) );

const clock = ( minutes: number ) =>
	`${ String( Math.floor( minutes / 60 ) % 24 ).padStart( 2, '0' ) }:${ String(
		minutes % 60,
	).padStart( 2, '0' ) }`;

/**
 * "9 AM" on the hour, "1:30 PM" otherwise.
 * @param minutes
 */
export function axisLabel( minutes: number ): string {
	if ( minutes % 60 !== 0 ) {
		return formatTime( clock( minutes ) );
	}
	return new Intl.DateTimeFormat( siteLocale(), { hour: 'numeric' } ).format(
		new Date( 2000, 0, 1, Math.floor( minutes / 60 ) % 24 ),
	);
}

/**
 * Tooltip text of a session or buffer block.
 * @param booking
 * @param kind
 */
export function blockTip( booking: ScheduleBooking, kind: Block[ 'kind' ] ): string {
	if ( kind === 'buffer' ) {
		return sprintf(
			/* translators: 1: buffer minutes, 2: client name */
			__( '%1$d min buffer after %2$s', 'solo-booking' ),
			booking.buffer_minutes,
			booking.name,
		);
	}
	const start = startOf( booking );
	return `${ formatTime( clock( start ) ) } – ${ formatTime(
		clock( start + booking.duration_minutes ),
	) } · ${ booking.name }`;
}
