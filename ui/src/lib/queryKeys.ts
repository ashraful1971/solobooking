export const queryKeys = {
	dashboard: [ 'dashboard' ] as const,
	dashboardSummary: [ 'dashboard', 'summary' ] as const,
	dashboardCalendar: ( from: string, to: string ) => [ 'dashboard', 'calendar', from, to ] as const,
	dashboardCalendars: [ 'dashboard', 'calendar' ] as const,
	dashboardDay: ( date: string ) => [ 'dashboard', 'day', date ] as const,
	dashboardStatistics: ( range: string, from?: string, to?: string ) =>
		[ 'dashboard', 'statistics', range, from ?? '', to ?? '' ] as const,
	bookings: [ 'bookings' ] as const,
	clients: [ 'clients' ] as const,
	bookingTypes: [ 'booking-types' ] as const,
	payments: [ 'payments' ] as const,
	options: [ 'options' ] as const,
	scheduleExceptions: [ 'schedule-exceptions' ] as const,
	slots: [ 'slots' ] as const,
	setup: [ 'setup' ] as const,
};
