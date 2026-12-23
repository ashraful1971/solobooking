import { addDays } from '@/lib/dates';

export const PREVIEW_DAYS = 7;
export const MAX_PREVIEW_DATES = 31;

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
