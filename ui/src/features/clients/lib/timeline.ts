import type { ClientProfileBooking } from '@/types/api';

/**
 * Upcoming bookings first (soonest first), then every other booking newest first.
 * Reference: design-concepts/coast-v8/clients.js (timeline).
 * @param bookings Newest first, as the profile endpoint returns them.
 */
export function timeline< T extends Pick< ClientProfileBooking, 'upcoming' > >(
	bookings: T[],
): T[] {
	const upcoming = bookings.filter( booking => booking.upcoming ).reverse();
	return [ ...upcoming, ...bookings.filter( booking => ! booking.upcoming ) ];
}

export const recentVisits = < T extends Pick< ClientProfileBooking, 'upcoming' > >(
	bookings: T[],
): T[] => timeline( bookings ).slice( 0, 3 );
