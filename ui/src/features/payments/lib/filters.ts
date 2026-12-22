import type { PaymentMethodKey, PaymentState } from '@/types/api';
import { DEFAULT_PERIOD, periodParams, type PeriodChoice } from './period';

export const PER_PAGE = 7;

export type PaymentTab = Exclude< PaymentState, 'closed' > | 'all';
export type SortKey = 'date' | 'client' | 'method' | 'status' | 'amount';
export type Direction = 'asc' | 'desc';

export interface DateBucket {
	start: string;
	end: string;
}

export interface FilterState {
	period: PeriodChoice;
	tab: PaymentTab;
	method: PaymentMethodKey | '';
	bucket: DateBucket | null;
	search: string;
	sort: SortKey;
	direction: Direction;
	page: number;
}

export type FilterAction =
	| { type: 'period'; period: PeriodChoice }
	| { type: 'tab'; tab: PaymentTab }
	| { type: 'search'; search: string }
	| { type: 'method'; method: PaymentMethodKey }
	| { type: 'bucket'; bucket: DateBucket }
	| { type: 'clear'; key: 'method' | 'bucket' }
	| { type: 'sort'; sort: SortKey }
	| { type: 'page'; page: number }
	| { type: 'cashList' }
	| { type: 'reset' };

export const initialFilters = ( period: PeriodChoice = DEFAULT_PERIOD ): FilterState => ( {
	period,
	tab: 'all',
	method: '',
	bucket: null,
	search: '',
	sort: 'date',
	direction: 'desc',
	page: 1,
} );

const sameBucket = ( a: DateBucket | null, b: DateBucket ) =>
	!! a && a.start === b.start && a.end === b.end;

/**
 * Filters reset within the period; the sort order is kept.
 * @param state
 */
const cleared = ( state: FilterState ): FilterState => ( {
	...initialFilters( state.period ),
	sort: state.sort,
	direction: state.direction,
} );

// Reference: design-concepts/coast-v8/payments.js (click handler, resetFilters, changePeriod).
export function reduceFilters( state: FilterState, action: FilterAction ): FilterState {
	switch ( action.type ) {
		case 'period':
			return { ...cleared( state ), period: action.period };
		case 'tab':
			return { ...state, tab: action.tab, method: '', bucket: null, page: 1 };
		case 'search':
			return { ...state, search: action.search, page: 1 };
		case 'method': {
			const method = state.method === action.method ? '' : action.method;
			return { ...cleared( state ), method, tab: method ? 'completed' : 'all' };
		}
		case 'bucket': {
			const bucket = sameBucket( state.bucket, action.bucket ) ? null : action.bucket;
			return { ...cleared( state ), bucket, tab: bucket ? 'completed' : 'all' };
		}
		case 'clear':
			return { ...state, [ action.key ]: action.key === 'method' ? '' : null, tab: 'all', page: 1 };
		case 'sort': {
			const flipped: Direction = state.direction === 'asc' ? 'desc' : 'asc';
			const fresh: Direction = action.sort === 'date' || action.sort === 'amount' ? 'desc' : 'asc';
			return {
				...state,
				sort: action.sort,
				direction: state.sort === action.sort ? flipped : fresh,
				page: 1,
			};
		}
		case 'page':
			return { ...state, page: Math.max( 1, action.page ) };
		case 'cashList':
			return { ...cleared( state ), method: 'cash', tab: 'pending' };
		case 'reset':
			return cleared( state );
	}
	return state;
}

export const isFiltered = ( state: FilterState, search: string ): boolean =>
	state.tab !== 'all' || state.method !== '' || state.bucket !== null || search !== '';

/**
 * Query for the list and the export; a chart bucket narrows the period to its days.
 * @param state
 * @param search the debounced search term
 */
export function exportParams( state: FilterState, search: string ): Record< string, string > {
	const params: Record< string, string > = state.bucket
		? { from: state.bucket.start, to: state.bucket.end }
		: periodParams( state.period );
	if ( state.tab !== 'all' ) {
		params.status = state.tab;
	}
	if ( state.method ) {
		params.method = state.method;
	}
	if ( search ) {
		params.search = search;
	}
	params.sort = state.sort;
	params.direction = state.direction;
	return params;
}

export const listParams = ( state: FilterState, search: string ): Record< string, string > => ( {
	...exportParams( state, search ),
	page: String( state.page ),
	per_page: String( PER_PAGE ),
} );

/**
 * The page to step back to once a change emptied the current one, else null.
 * @param page
 * @param rows
 * @param total
 */
export function clampPage( page: number, rows: number, total: number ): number | null {
	if ( rows > 0 || page <= 1 ) {
		return null;
	}
	return Math.max( 1, Math.ceil( total / PER_PAGE ) );
}
