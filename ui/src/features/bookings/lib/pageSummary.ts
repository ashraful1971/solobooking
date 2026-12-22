import { _n, sprintf } from '@wordpress/i18n';
import type { BookingsSummary } from '@/types/api';
import { bookingCount } from './timeline';

/**
 * "10 upcoming · 4 today"
 * @param summary
 */
export const headerSummary = ( summary: BookingsSummary ): string =>
	[
		sprintf(
			/* translators: %d: number of upcoming bookings */
			_n( '%d upcoming', '%d upcoming', summary.upcoming, 'solo-booking' ),
			summary.upcoming,
		),
		sprintf(
			/* translators: %d: number of bookings today */
			_n( '%d today', '%d today', summary.today, 'solo-booking' ),
			summary.today,
		),
	].join( ' · ' );

/**
 * "1–6 of 10 bookings" across pages, "4 bookings" on a single page.
 * @param page
 * @param perPage
 * @param total
 * @param count
 */
export function pageSummary( page: number, perPage: number, total: number, count: number ): string {
	if ( total <= perPage ) {
		return bookingCount( total );
	}
	const first = ( page - 1 ) * perPage + 1;
	return sprintf(
		/* translators: 1: first row number, 2: last row number, 3: total bookings */
		_n( '%1$d–%2$d of %3$d booking', '%1$d–%2$d of %3$d bookings', total, 'solo-booking' ),
		first,
		first + count - 1,
		total,
	);
}

/**
 * The page to step back to when a change emptied the current (last) page.
 * @param page
 * @param count
 * @param total
 * @param perPage
 */
export const clampedPage = (
	page: number,
	count: number,
	total: number,
	perPage: number,
): number | null =>
	count === 0 && total > 0 && page > 1 ? Math.min( page - 1, Math.ceil( total / perPage ) ) : null;
