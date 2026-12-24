import type { Booking } from '@/types/api';

const instant = ( utc: string ) => Date.parse( `${ utc.replace( ' ', 'T' ) }Z` );

/**
 * Milliseconds until the earliest listed session of today that is still running or ahead ends
 * (its status may change then); null when there is none.
 * @param bookings
 * @param today
 * @param now
 */
export function nextRefreshDelay( bookings: Booking[], today: string, now: number ): number | null {
	const ends = bookings
		.filter( booking => booking.start_local.slice( 0, 10 ) === today && booking.end_utc )
		.map( booking => instant( booking.end_utc as string ) )
		.filter( end => end > now );
	return ends.length > 0 ? Math.min( ...ends ) - now : null;
}
