import type { ClientSort, SortDirection } from '@/types/api';

// Reference: design-concepts/coast-v8/clients.js (data.sort click handler).
const STARTS_DESCENDING: ClientSort[] = [ 'paid', 'last', 'count' ];

/**
 * Activating the active heading flips it; a new heading starts descending for
 * Total paid, Last booking and Bookings, ascending otherwise.
 * @param current
 * @param current.sort
 * @param current.direction
 * @param key
 */
export function nextSortState(
	current: { sort: ClientSort; direction: SortDirection },
	key: ClientSort,
): { sort: ClientSort; direction: SortDirection } {
	if ( current.sort === key ) {
		return { sort: key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
	}
	return { sort: key, direction: STARTS_DESCENDING.includes( key ) ? 'desc' : 'asc' };
}
