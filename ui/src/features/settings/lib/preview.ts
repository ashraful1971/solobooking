import { zoneOffsetMs } from '@/lib/timezone';

export const PREVIEW_DAYS = 7;
export const MAX_PREVIEW_DATES = 31;

/**
 * Today's date (Y-m-d) in the business time zone.
 * @param timeZone
 * @param now
 */
export const businessToday = ( timeZone: string, now: number = Date.now() ): string => {
	let offset = 0;
	try {
		offset = zoneOffsetMs( now, timeZone );
	} catch {
		// An unknown zone falls back to UTC.
	}
	return new Date( now + offset ).toISOString().slice( 0, 10 );
};

/**
 * Calendar arithmetic on Y-m-d strings (UTC-based, so no DST surprises).
 * @param date
 * @param days
 */
export const addDays = ( date: string, days: number ): string => {
	const [ year, month, day ] = date.split( '-' ).map( Number );
	return new Date( Date.UTC( year, month - 1, day + days ) ).toISOString().slice( 0, 10 );
};

/**
 * The next seven days, or — on the Time off tab with entries — the dates those entries change.
 * @param today
 * @param entryDates
 * @param timeOffTab
 */
export const previewDates = (
	today: string,
	entryDates: string[],
	timeOffTab: boolean,
): string[] => {
	if ( timeOffTab && entryDates.length ) {
		return [ ...new Set( entryDates ) ].sort().slice( 0, MAX_PREVIEW_DATES );
	}
	return Array.from( { length: PREVIEW_DAYS }, ( _, i ) => addDays( today, i ) );
};
