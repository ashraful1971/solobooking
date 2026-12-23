import { siteLocale } from './format';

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

export const formatWallDate = ( ymd: string, options: Intl.DateTimeFormatOptions ): string =>
	new Intl.DateTimeFormat( siteLocale(), options ).format( wallDate( ymd ) );

/**
 * "Thu, Dec 17"
 * @param ymd
 */
export const shortDay = ( ymd: string ): string =>
	formatWallDate( ymd, { weekday: 'short', month: 'short', day: 'numeric' } );

/**
 * Today's date in the business time zone (the browser's zone when unknown).
 * @param timeZone
 * @param now
 */
export function businessToday( timeZone?: string, now: number = Date.now() ): string {
	try {
		const parts = new Intl.DateTimeFormat( 'en-CA', {
			timeZone: timeZone || undefined,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
		} ).formatToParts( new Date( now ) );
		const get = ( type: string ) => parts.find( part => part.type === type )?.value ?? '';
		return `${ get( 'year' ) }-${ get( 'month' ) }-${ get( 'day' ) }`;
	} catch {
		return toYmd( new Date( now ) );
	}
}
