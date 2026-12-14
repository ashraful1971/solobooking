export type DepositType = 'fixed' | 'percent' | '';

export interface BookingType {
	id: number;
	name: string;
	description?: string | null;
	price: number;
	duration: number;
	buffer_time?: number;
	deposit_type?: DepositType | null;
	deposit_amount?: number | null;
	active?: boolean | number;
	bookings_count?: number;
}

export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'expired';

export interface Booking {
	id: number;
	booking_type_id: number;
	booking_type?: string;
	name: string;
	phone?: string | null;
	email?: string | null;
	start_local: string;
	end_local?: string;
	amount: number | string;
	paid_amount?: number | string;
	status: BookingStatus;
	description?: string | null;
}

export interface Payment {
	id: number;
	amount: number | string;
	method: string;
	transaction_id: string | null;
	status: string;
	created_at: string;
}

export interface PaginatedResponse< T > {
	results: T[];
	total: number;
	limit: number;
	counts?: Record< string, number >;
}

export interface ApiResponse< T > {
	success: boolean;
	data: T;
	message?: string;
}

export interface BookingSummary {
	id?: number;
	duration?: number;
	name: string;
	start_local: string;
	end_local?: string;
	status: string;
	service?: string;
	booking_type?: string;
	amount?: number | string;
}

export interface DashboardData {
	total_bookings: number;
	approved_bookings: number;
	pending_bookings: number;
	total_revenue: number | string;
	upcoming_bookings: BookingSummary[];
	today_bookings?: BookingSummary[];
	trends?: { bookings: number[]; revenue: number[] };
}

export interface ScheduleException {
	id: number;
	type: 'block' | 'open';
	title: string | null;
	date: string;
	start: string;
	end: string;
	all_day: boolean;
}

export type Settings = Record< string, string >;
