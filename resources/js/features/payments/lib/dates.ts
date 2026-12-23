import { __ } from '@wordpress/i18n';
import { addDays, formatWallDate } from '@/lib/dates';
import { formatTime } from '@/lib/format';

/**
 * "Today", "Yesterday", "Tomorrow", else "Dec 14" ("Dec 14, 2025" in another year).
 * @param ymd
 * @param today
 */
export function relativeDay( ymd: string, today: string ): string {
	if ( ymd === today ) {
		return __( 'Today', 'solo-booking' );
	}
	if ( ymd === addDays( today, -1 ) ) {
		return __( 'Yesterday', 'solo-booking' );
	}
	if ( ymd === addDays( today, 1 ) ) {
		return __( 'Tomorrow', 'solo-booking' );
	}
	return formatWallDate(
		ymd,
		ymd.slice( 0, 4 ) === today.slice( 0, 4 )
			? { month: 'short', day: 'numeric' }
			: { month: 'short', day: 'numeric', year: 'numeric' },
	);
}

/**
 * "Dec 16, 2026" from a local "Y-m-d[ H:i:s]".
 * @param local
 */
export const fullDate = ( local: string ): string =>
	formatWallDate( local.slice( 0, 10 ), { month: 'short', day: 'numeric', year: 'numeric' } );

/**
 * "Dec 16, 2026, 1:00 PM" from a local "Y-m-d H:i:s".
 * @param local
 */
export const dateTime = ( local: string ): string =>
	`${ fullDate( local ) }, ${ formatTime( local.slice( 11, 16 ) ) }`;

/**
 * "Today · 1:00 PM" for a local appointment start.
 * @param local
 * @param today
 */
export const dayAndTime = ( local: string, today: string ): string =>
	`${ relativeDay( local.slice( 0, 10 ), today ) } · ${ formatTime( local.slice( 11, 16 ) ) }`;

/**
 * "Wed, Dec 16, 2026 · 8:40 AM" from a local "Y-m-d H:i:s".
 * @param local
 */
export const receiptDate = ( local: string ): string =>
	`${ formatWallDate( local.slice( 0, 10 ), {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		year: 'numeric',
	} ) } · ${ formatTime( local.slice( 11, 16 ) ) }`;
