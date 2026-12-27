import type { BookingView } from '@/types/api';

export type AgendaEmptyKind = 'open-day' | 'past-day' | 'closed-day' | 'caught-up' | 'no-matches';

interface EmptyContext {
	view: BookingView;
	search: string;
	status: string;
	serviceId: number | null;
	date: string | null;
	today: string;
	pendingTotal: number;
	/** Whether the selected date has working hours (unknown → treated as open). */
	dateOpen: boolean;
}

// Reference: design-concepts/coast-v8/bookings.js (renderList, the empty branch).
export function agendaEmptyKind( context: EmptyContext ): AgendaEmptyKind {
	const freeDay =
		Boolean( context.date ) && ! context.search && ! context.status && ! context.serviceId;
	if ( freeDay && context.date ) {
		if ( ! context.dateOpen ) {
			return 'closed-day';
		}
		return context.date < context.today ? 'past-day' : 'open-day';
	}
	if ( context.view === 'pending' && context.pendingTotal === 0 ) {
		return 'caught-up';
	}
	return 'no-matches';
}
