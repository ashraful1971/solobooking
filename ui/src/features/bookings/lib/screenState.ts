import { addDays } from '@/lib/dates';
import type { BookingView } from '@/types/api';
import { weekOf } from './timeline';

export interface ListState {
	view: BookingView;
	search: string;
	serviceId: number | null;
	status: string;
	date: string | null;
	page: number;
	/** First day of the week shown in the week panel. */
	week: string;
}

export type FilterKey = 'date' | 'service' | 'status';

export type ListAction =
	| { type: 'tab'; view: BookingView }
	| { type: 'search'; search: string }
	| { type: 'service'; serviceId: number | null }
	| { type: 'status'; status: string }
	| { type: 'date'; date: string | null }
	| { type: 'day'; date: string }
	| { type: 'today' }
	| { type: 'reset' }
	| { type: 'remove'; key: FilterKey }
	| { type: 'page'; page: number }
	| { type: 'week'; step: -1 | 1 }
	| { type: 'saved'; view: 'upcoming' | 'past'; date: string };

export interface ListContext {
	today: string;
	startOfWeek: number;
}

export const initialList = ( context: ListContext ): ListState => ( {
	view: 'upcoming',
	search: '',
	serviceId: null,
	status: '',
	date: null,
	page: 1,
	week: weekOf( context.today, context.startOfWeek ),
} );

const showDay = ( date: string, context: ListContext ): ListState => ( {
	...initialList( context ),
	view: 'all',
	date,
	week: weekOf( date, context.startOfWeek ),
} );

// The V8 agenda transitions. Reference: design-concepts/coast-v8/bookings.js.
export function reduceList(
	state: ListState,
	action: ListAction,
	context: ListContext,
): ListState {
	switch ( action.type ) {
		case 'tab':
			return { ...state, view: action.view, page: 1, date: null, status: '' };
		case 'search':
			return { ...state, search: action.search, page: 1 };
		case 'service':
			return { ...state, serviceId: action.serviceId, page: 1 };
		case 'status':
			return { ...state, status: action.status, view: 'all', page: 1 };
		case 'date':
			return action.date
				? {
						...state,
						date: action.date,
						view: 'all',
						page: 1,
						week: weekOf( action.date, context.startOfWeek ),
				  }
				: { ...state, date: null, page: 1 };
		case 'day':
			return state.date === action.date ? initialList( context ) : showDay( action.date, context );
		case 'today':
			return reduceList( state, { type: 'day', date: context.today }, context );
		case 'reset':
			return initialList( context );
		case 'remove':
			if ( action.key === 'date' ) {
				return { ...state, date: null, page: 1 };
			}
			return action.key === 'service'
				? { ...state, serviceId: null, page: 1 }
				: { ...state, status: '', page: 1 };
		case 'page':
			return { ...state, page: Math.max( 1, action.page ) };
		case 'week':
			return { ...state, week: addDays( state.week, action.step * 7 ) };
		case 'saved':
			return {
				...initialList( context ),
				view: action.view,
				week: weekOf( action.date, context.startOfWeek ),
			};
		default:
			return state;
	}
}
