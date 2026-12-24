import type { ClientFilter, ClientSort, SortDirection } from '@/types/api';

export const PER_PAGE = 7;

export interface DirectoryQuery {
	search: string;
	filter: ClientFilter;
	sort: ClientSort;
	direction: SortDirection;
}

export const DEFAULT_QUERY: DirectoryQuery = {
	search: '',
	filter: 'all',
	sort: 'next',
	direction: 'asc',
};

/**
 * Export (and list) parameters; server defaults are left out.
 * @param query
 */
export function exportParams( query: DirectoryQuery ): URLSearchParams {
	const params = new URLSearchParams();
	const search = query.search.trim();
	if ( search ) {
		params.set( 'search', search );
	}
	if ( query.filter !== DEFAULT_QUERY.filter ) {
		params.set( 'filter', query.filter );
	}
	if ( query.sort !== DEFAULT_QUERY.sort ) {
		params.set( 'sort', query.sort );
	}
	if ( query.direction !== DEFAULT_QUERY.direction ) {
		params.set( 'direction', query.direction );
	}
	return params;
}

export function listParams( query: DirectoryQuery & { page: number } ): URLSearchParams {
	const params = exportParams( query );
	if ( query.page > 1 ) {
		params.set( 'page', String( query.page ) );
	}
	params.set( 'per_page', String( PER_PAGE ) );
	return params;
}

/** The profile endpoint's history cap (ClientService::HISTORY_LIMIT). */
export const HISTORY_LIMIT = 500;
