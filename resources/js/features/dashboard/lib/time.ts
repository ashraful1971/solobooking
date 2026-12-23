import { zoneOffsetMs } from '@/lib/timezone';

export const MINUTES_PER_DAY = 1440;
const MS_PER_DAY = 86_400_000;

export interface LocalMoment {
	date: string;
	minutes: number;
}

/** The business wall clock plus the instant it was read at (ms, whole minutes). */
export interface Clock extends LocalMoment {
	instant: number;
}

/**
 * "2026-12-16 14:30:00" (UTC) → epoch ms. Durations and countdowns use this, never wall-clock
 * minutes, so DST transitions cannot skew them.
 * @param value
 */
export const utcMs = ( value: string ): number => Date.parse( `${ value.replace( ' ', 'T' ) }Z` );

export const minutesBetween = ( startUtc: string, endUtc: string ): number =>
	Math.round( ( utcMs( endUtc ) - utcMs( startUtc ) ) / 60_000 );

const utcDay = ( date: string ): number => {
	const [ year, month, day ] = date.split( '-' ).map( Number );
	return Date.UTC( year, month - 1, day );
};

/**
 * "2026-12-16 14:30:00" (business wall clock) → date + minutes since midnight.
 * @param value
 */
export const parseLocal = ( value: string ): LocalMoment => ( {
	date: value.slice( 0, 10 ),
	minutes: Number( value.slice( 11, 13 ) ) * 60 + Number( value.slice( 14, 16 ) ),
} );

/**
 * Whole days from `b` to `a` (positive when `a` is later).
 * @param a
 * @param b
 */
export const dayDiff = ( a: string, b: string ): number =>
	Math.round( ( utcDay( a ) - utcDay( b ) ) / MS_PER_DAY );

export const addDays = ( date: string, days: number ): string =>
	new Date( utcDay( date ) + days * MS_PER_DAY ).toISOString().slice( 0, 10 );

/**
 * Minutes of `moment` counted from midnight of `base` (may exceed a day or be negative).
 * @param moment
 * @param base
 */
export const minutesFrom = ( moment: LocalMoment, base: string ): number =>
	dayDiff( moment.date, base ) * MINUTES_PER_DAY + moment.minutes;

/**
 * The business wall clock at an instant.
 * @param instantMs
 * @param timeZone
 */
export const momentAt = ( instantMs: number, timeZone: string ): LocalMoment => {
	const shifted = new Date( instantMs + zoneOffsetMs( instantMs, timeZone ) );
	return {
		date: shifted.toISOString().slice( 0, 10 ),
		minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
	};
};

/**
 * "09:30" / "24:00" → minutes since midnight.
 * @param time
 */
export const clockMinutes = ( time: string ): number => {
	const [ hours, minutes ] = time.split( ':' ).map( Number );
	return hours * 60 + ( minutes || 0 );
};

/**
 * Minutes since midnight → "HH:MM" for the shared time formatter.
 * @param minutes
 */
export const clockString = ( minutes: number ): string => {
	const wrapped = ( ( minutes % MINUTES_PER_DAY ) + MINUTES_PER_DAY ) % MINUTES_PER_DAY;
	return `${ String( Math.floor( wrapped / 60 ) ).padStart( 2, '0' ) }:${ String(
		wrapped % 60,
	).padStart( 2, '0' ) }`;
};

/**
 * A Date at local noon for a calendar day, so Intl formatting never shifts the day.
 * @param date
 */
export const noonOf = ( date: string ): Date => {
	const [ year, month, day ] = date.split( '-' ).map( Number );
	return new Date( year, month - 1, day, 12 );
};
