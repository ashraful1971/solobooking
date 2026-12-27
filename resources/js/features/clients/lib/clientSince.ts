import { __, sprintf } from '@wordpress/i18n';
import { formatWallDate } from '@/lib/dates';
import { clientDate } from './bookingDate';

/**
 * "Client since November 2026", or "First booking on Dec 18" while the first booking is still ahead.
 * @param firstBooking Business-local `Y-m-d H:i:s`.
 * @param today        Business-local `Y-m-d`.
 */
export function clientSince( firstBooking: string, today: string ): string {
	const ymd = firstBooking.slice( 0, 10 );
	if ( ymd > today ) {
		return sprintf(
			/* translators: %s: date of the client's first booking, e.g. "Dec 18" */
			__( 'First booking on %s', 'solo-booking' ),
			clientDate( ymd, today ),
		);
	}
	return sprintf(
		/* translators: %s: month and year, e.g. "November 2026" */
		__( 'Client since %s', 'solo-booking' ),
		formatWallDate( ymd, { month: 'long', year: 'numeric' } ),
	);
}
