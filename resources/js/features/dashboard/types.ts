export interface DashboardPayment {
	id: number;
	method: string;
	status: string;
	amount: number;
}

export interface DashboardBooking {
	id: number;
	booking_type_id: number;
	name: string;
	email: string | null;
	phone: string | null;
	description: string | null;
	status: string;
	amount: number;
	paid_amount: number;
	currency: string;
	start_local: string;
	end_local: string;
	start_utc: string;
	end_utc: string;
	service: string;
	duration: number | null;
	buffer_minutes: number;
	payment: DashboardPayment | null;
}

export interface AttentionItem extends DashboardBooking {
	reason: 'pending' | 'cash_due';
}

export interface DashboardData {
	now: string;
	business_tz: string;
	today: string;
	owner: { name: string; business_name: string };
	today_bookings: DashboardBooking[];
	upcoming_bookings: DashboardBooking[];
	attention: { total: number; items: AttentionItem[] };
}

export interface HoursWindow {
	start: string;
	end: string;
}

export interface CalendarDay {
	bookings: number;
	hours: HoursWindow[];
}

export interface CalendarData {
	from: string;
	to: string;
	days: Record< string, CalendarDay >;
}

export interface DayData {
	date: string;
	bookings: DashboardBooking[];
}

export type StatisticsRange =
	| 'last_7_days'
	| 'last_30_days'
	| 'this_month'
	| 'last_month'
	| 'custom';

export interface StatisticsDay {
	date: string;
	bookings: number;
	received: number;
}

export interface StatisticsData {
	period: { range: StatisticsRange; start: string; end: string; days: number };
	days: StatisticsDay[];
	totals: { bookings: number; received: number };
}

export interface StatisticsQuery {
	range: StatisticsRange;
	from?: string;
	to?: string;
}
