import { __, sprintf } from '@wordpress/i18n';
import type { BookingType, ServiceStatus } from '@/types/api';

export interface ServiceFilters {
	status: ServiceStatus;
	search: string;
}

export const matchesFilters = (
	service: Pick< BookingType, 'name' | 'active' >,
	{ status, search }: ServiceFilters,
): boolean =>
	( status === 'all' || Boolean( service.active ) === ( status === 'active' ) ) &&
	service.name.toLowerCase().includes( search.trim().toLowerCase() );

/**
 * The selected service, or the first listed one when it is gone from the list.
 * @param results
 * @param selectedId
 */
export const resolveSelection = (
	results: BookingType[],
	selectedId: number | null,
): BookingType | undefined => results.find( s => s.id === selectedId ) ?? results[ 0 ];

export const summaryText = ( counts: { active: number; hidden: number } ): string =>
	sprintf(
		/* translators: 1: number of active services, 2: number of hidden services */
		__( '%1$d active · %2$d hidden', 'solo-booking' ),
		counts.active,
		counts.hidden,
	);

/**
 * The page to show when the current one has emptied (last row deleted or hidden), else null.
 * @param page
 * @param resultCount
 * @param total
 * @param limit
 */
export const clampedPage = (
	page: number,
	resultCount: number,
	total: number,
	limit: number,
): number | null =>
	resultCount === 0 && total > 0 && limit > 0 && page > 1
		? Math.min( page - 1, Math.ceil( total / limit ) )
		: null;
