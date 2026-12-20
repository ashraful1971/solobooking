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
	active?: boolean;
	tile_color?: string | null;
	bookings_count?: number;
}

export type ServiceStatus = 'all' | 'active' | 'hidden';

export interface BookingTypeList extends PaginatedResponse< BookingType > {
	counts: Record< ServiceStatus, number >;
	context: { default_buffer: number; owner_name: string };
}

export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'expired';

export type PaymentStatus = 'pending' | 'completed' | 'rejected' | 'refunded';

export interface BookingPayment {
	id: number;
	method: string;
	status: PaymentStatus;
	amount: number;
}

export interface Booking {
	id: number;
	booking_type_id: number;
	booking_type?: string;
	name: string;
	phone?: string | null;
	email?: string | null;
	start_local: string;
	end_local?: string;
	amount: number;
	paid_amount?: number;
	status: BookingStatus;
	description?: string | null;
	payment?: BookingPayment | null;
}

export interface Client {
	name: string;
	phone: string | null;
	email: string;
	bookings_count: number;
	total_paid: number;
	last_booking: string | null;
	next_booking: string | null;
}

export interface Payment {
	id: number;
	amount: number;
	method: string;
	transaction_id: string | null;
	status: string;
	created_at: string;
}

export interface PaginatedResponse< T > {
	results: T[];
	total: number;
	limit: number;
	has_more?: boolean;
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
	amount?: number;
}

export interface DashboardData {
	total_bookings: number;
	approved_bookings: number;
	pending_bookings: number;
	total_revenue: number;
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

export type EmailDefaults = Record<
	'confirmation' | 'reminder' | 'reschedule' | 'cancellation',
	{ subject: string; message: string }
>;
