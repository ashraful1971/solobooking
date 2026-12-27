import { wallTimeToInstant } from '../lib/timezone';
import { safeTimeZone } from '../lib/locale';
import type { SlotRecord, SlotsByDate } from '../types';

const DAY_MS = 86400000;

const keyFormats = new Map< string, Intl.DateTimeFormat >();

/**
 * The calendar date (YYYY-MM-DD) of an instant in a zone.
 * @param ms
 * @param zone
 */
export function localDate( ms: number, zone: string ): string {
	const tz = safeTimeZone( zone );
	let format = keyFormats.get( tz );
	if ( ! format ) {
		format = new Intl.DateTimeFormat( 'en-CA', {
			timeZone: tz,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
		} );
		keyFormats.set( tz, format );
	}
	const parts = format.formatToParts( ms );
	const get = ( type: string ) => parts.find( part => part.type === type )?.value ?? '';
	return `${ get( 'year' ) }-${ get( 'month' ) }-${ get( 'day' ) }`;
}

export function shiftDate( date: string, days: number ): string {
	const [ y, m, d ] = date.split( '-' ).map( Number );
	return new Date( Date.UTC( y, m - 1, d ) + days * DAY_MS ).toISOString().slice( 0, 10 );
}

export function daysBetween( from: string, to: string ): number {
	const at = ( date: string ) => {
		const [ y, m, d ] = date.split( '-' ).map( Number );
		return Date.UTC( y, m - 1, d );
	};
	return Math.round( ( at( to ) - at( from ) ) / DAY_MS );
}

/**
 * Slot strings from one `bookings/slots` month payload as records, earliest first.
 * @param payload
 * @param businessTz
 */
export function toRecords( payload: SlotsByDate, businessTz: string ): SlotRecord[] {
	const records: SlotRecord[] = [];
	for ( const [ businessDate, ranges ] of Object.entries( payload ?? {} ) ) {
		for ( const startTime of ranges ?? [] ) {
			const [ from, to ] = startTime.split( '-' );
			if ( ! from || ! to ) {
				continue;
			}
			// A range ending at (or before) its start, e.g. "23:00:00-00:00:00", ends the next day.
			const endDate = to <= from ? shiftDate( businessDate, 1 ) : businessDate;
			records.push( {
				businessDate,
				startTime,
				startMs: wallTimeToInstant( businessDate, from, businessTz ).getTime(),
				endMs: wallTimeToInstant( endDate, to, businessTz ).getTime(),
			} );
		}
	}
	return records.sort( ( a, b ) => a.startMs - b.startMs );
}

/**
 * Records grouped by their date in the display zone, in date order.
 * @param records
 * @param zone
 */
export function groupByLocalDate(
	records: SlotRecord[],
	zone: string,
): Map< string, SlotRecord[] > {
	const sorted = [ ...records ].sort( ( a, b ) => a.startMs - b.startMs );
	const map = new Map< string, SlotRecord[] >();
	for ( const record of sorted ) {
		const key = localDate( record.startMs, zone );
		const list = map.get( key );
		if ( list ) {
			list.push( record );
		} else {
			map.set( key, [ record ] );
		}
	}
	return map;
}

export interface MonthRef {
	year: number;
	month: number;
	key: string;
}

/**
 * Business months from today's month to the month of today + maxAdvance days.
 * @param today
 * @param maxAdvance
 */
export function monthsInWindow( today: string, maxAdvance: number ): MonthRef[] {
	const last = shiftDate( today, Math.max( 0, maxAdvance ) );
	const months: MonthRef[] = [];
	let [ year, month ] = today.split( '-' ).map( Number );
	const [ lastYear, lastMonth ] = last.split( '-' ).map( Number );
	while ( year < lastYear || ( year === lastYear && month <= lastMonth ) ) {
		months.push( { year, month, key: `${ year }-${ String( month ).padStart( 2, '0' ) }` } );
		month++;
		if ( month > 12 ) {
			month = 1;
			year++;
		}
	}
	return months;
}

export interface MonthGrid {
	first: string;
	leading: number;
	days: string[];
	earlier?: string;
	later?: string;
}

/**
 * The month that contains `date`, padded to start on `weekStart` (0 = Sunday).
 * @param date
 * @param keys
 * @param weekStart
 */
export function monthWindow( date: string, keys: string[], weekStart: number ): MonthGrid {
	const first = `${ date.slice( 0, 7 ) }-01`;
	const [ y, m ] = date.split( '-' ).map( Number );
	const length = new Date( Date.UTC( y, m, 0 ) ).getUTCDate();
	const lastDay = shiftDate( first, length - 1 );
	const weekday = new Date( `${ first }T12:00:00Z` ).getUTCDay();
	return {
		first,
		leading: ( weekday - weekStart + 7 ) % 7,
		days: Array.from( { length }, ( _, i ) => shiftDate( first, i ) ),
		...adjacentDates( keys, first, lastDay ),
	};
}

export interface WeekWindow {
	days: string[];
	earlier?: string;
	later?: string;
}

/**
 * Seven consecutive days in chunks counted from the first available date (V8 week strip).
 * @param date
 * @param keys
 */
export function weekWindow( date: string, keys: string[] ): WeekWindow {
	const origin = keys[ 0 ] ?? date;
	const offset = Math.floor( daysBetween( origin, date ) / 7 ) * 7;
	const start = shiftDate( origin, offset );
	const end = shiftDate( start, 6 );
	return {
		days: Array.from( { length: 7 }, ( _, i ) => shiftDate( start, i ) ),
		...adjacentDates( keys, start, end ),
	};
}

/**
 * The nearest available dates before `from` and after `to`.
 * @param keys
 * @param from
 * @param to
 */
export function adjacentDates(
	keys: string[],
	from: string,
	to: string,
): { earlier?: string; later?: string } {
	const before = keys.filter( key => key < from );
	return {
		earlier: before[ before.length - 1 ],
		later: keys.find( key => key > to ),
	};
}

/**
 * When a date has fewer than 4 times, the next date's first 4 times.
 * @param byDate
 * @param date
 */
export function nextDaySuggestion(
	byDate: Map< string, SlotRecord[] >,
	date: string,
): { date: string; records: SlotRecord[] } | null {
	const times = byDate.get( date ) ?? [];
	if ( times.length >= 4 ) {
		return null;
	}
	const next = [ ...byDate.keys() ].find( key => key > date );
	return next ? { date: next, records: ( byDate.get( next ) ?? [] ).slice( 0, 4 ) } : null;
}

export type DayPeriod = 'morning' | 'afternoon' | 'evening';

export function dayPeriod( ms: number, zone: string ): DayPeriod {
	const hour = Number(
		new Intl.DateTimeFormat( 'en-US', {
			timeZone: safeTimeZone( zone ),
			hour: 'numeric',
			hourCycle: 'h23',
		} ).format( ms ),
	);
	if ( hour < 12 ) {
		return 'morning';
	}
	return hour < 17 ? 'afternoon' : 'evening';
}

/**
 * The date to show after a zone change: where the selected date's first time now falls.
 * @param previous
 * @param byDate
 * @param zone
 */
export function remapDate(
	previous: SlotRecord | undefined,
	byDate: Map< string, SlotRecord[] >,
	zone: string,
): string | undefined {
	if ( previous ) {
		const key = localDate( previous.startMs, zone );
		if ( byDate.has( key ) ) {
			return key;
		}
	}
	return byDate.keys().next().value;
}
