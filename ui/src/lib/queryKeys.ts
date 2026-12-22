export const queryKeys = {
	dashboard: [ 'dashboard' ] as const,
	dashboardSummary: [ 'dashboard', 'summary' ] as const,
	dashboardCalendar: ( from: string, to: string ) => [ 'dashboard', 'calendar', from, to ] as const,
	dashboardCalendars: [ 'dashboard', 'calendar' ] as const,
	dashboardDay: ( date: string ) => [ 'dashboard', 'day', date ] as const,
	dashboardStatistics: ( range: string, from?: string, to?: string ) =>
		[ 'dashboard', 'statistics', range, from ?? '', to ?? '' ] as const,
	bookings: [ 'bookings' ] as const,
	bookingsList: ( params: Record< string, string | number > ) =>
		[ 'bookings', 'list', params ] as const,
	bookingsSchedule: ( from: string, to: string ) => [ 'bookings', 'schedule', from, to ] as const,
	bookingDetail: ( id: number ) => [ 'bookings', 'detail', id ] as const,
	slotsMonth: ( typeId: number, month: string, excludeId?: number ) =>
		[ 'slots', typeId, month, excludeId ?? 0 ] as const,
	slotsNext: ( typeId: number, after: string, excludeId?: number ) =>
		[ 'slots', 'next', typeId, after, excludeId ?? 0 ] as const,
	clients: [ 'clients' ] as const,
	bookingTypes: [ 'booking-types' ] as const,
	payments: [ 'payments' ] as const,
	options: [ 'options' ] as const,
	scheduleExceptions: [ 'schedule-exceptions' ] as const,
	slots: [ 'slots' ] as const,
	setup: [ 'setup' ] as const,
};
