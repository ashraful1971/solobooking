import { siteLocale } from './format';
import { zoneOffsetMs } from './timezone';

/**
 * Business-local calendar dates ("Y-m-d") as wall dates: they are formatted and stepped
 * without ever passing through the browser's time zone.
 * @param ymd
 */
export const wallDate = ( ymd: string ): Date => {
	const [ year, month, day ] = ymd.split( '-' ).map( Number );
	return new Date( year, month - 1, day );
};

export const toYmd = ( date: Date ): string =>
	`${ date.getFullYear() }-${ String( date.getMonth() + 1 ).padStart( 2, '0' ) }-${ String(
		date.getDate(),
	).padStart( 2, '0' ) }`;

export const addDays = ( ymd: string, days: number ): string => {
	const date = wallDate( ymd );
	date.setDate( date.getDate() + days );
	return toYmd( date );
};

/**
 * "2026-12-16" → "2026-12"
 * @param ymd
 */
export const monthOf = ( ymd: string ): string => ymd.slice( 0, 7 );

export const formatWallDate = ( ymd: string, options: Intl.DateTimeFormatOptions ): string =>
	new Intl.DateTimeFormat( siteLocale(), options ).format( wallDate( ymd ) );

/**
 * "Thu, Dec 17"
 * @param ymd
 */
export const shortDay = ( ymd: string ): string =>
	formatWallDate( ymd, { weekday: 'short', month: 'short', day: 'numeric' } );

/**
 * Today's date in the business time zone (the browser's zone when missing or unknown).
 * @param timeZone
 * @param now
 */
export function businessToday( timeZone?: string, now: number = Date.now() ): string {
	if ( ! timeZone ) {
		return toYmd( new Date( now ) );
	}
	try {
		return new Date( now + zoneOffsetMs( now, timeZone ) ).toISOString().slice( 0, 10 );
	} catch {
		return toYmd( new Date( now ) );
	}
}
