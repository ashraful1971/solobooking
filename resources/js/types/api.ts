export type DepositType = 'fixed' | 'percent' | '';

export type QuestionType = 'text' | 'textarea' | 'select' | 'checkbox';

/** A question a service asks when it is booked. */
export interface Question {
	id: string;
	type: QuestionType;
	label: string;
	required: boolean;
	/** Dropdown only. */
	options: string[];
}

/** A booking's answer, with the question as it was asked. A ticked checkbox is `yes`. */
export interface Answer {
	id: string;
	type: QuestionType;
	label: string;
	value: string;
}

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
	questions?: Question[];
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

export type BookingService = Pick<
	BookingType,
	| 'id'
	| 'name'
	| 'duration'
	| 'price'
	| 'buffer_time'
	| 'deposit_type'
	| 'deposit_amount'
	| 'active'
	| 'tile_color'
>;

export interface Booking {
	id: number;
	booking_type_id: number;
	booking_type?: BookingService | null;
	/** Name of the service when it was booked. */
	service_name: string;
	name: string;
	phone?: string | null;
	email?: string | null;
	start_local: string;
	end_local?: string;
	start_utc?: string;
	end_utc?: string;
	amount: number;
	/** Net of refunds, over all payments. */
	paid_amount: number;
	currency: string;
	status: BookingStatus;
	description?: string | null;
	answers?: Answer[];
	/** The payment made with the booking. */
	payment?: BookingPayment | null;
	/** From here on: absent in the copy a list shows before the booking itself has loaded. */
	balance_due?: number;
	can_delete?: boolean;
	created_at?: string;
	source?: 'form' | 'admin';
	cancelled_at?: string | null;
	cancelled_by?: 'owner' | 'customer' | null;
}

export type BookingView = 'upcoming' | 'pending' | 'past' | 'all';

export interface BookingsSummary {
	upcoming: number;
	today: number;
	pending: number;
	all: number;
}

export interface BookingsPage extends PaginatedResponse< Booking > {
	count: number;
	current_page: number;
	today: string;
	summary: BookingsSummary;
}

export interface ScheduleBooking {
	id: number;
	name: string;
	status: BookingStatus;
	service: string;
	start_local: string;
	end_local: string;
	duration_minutes: number;
	buffer_minutes: number;
}

export interface WeekSchedule {
	from: string;
	to: string;
	today: string;
	days: { date: string; windows: [ string, string ][] }[];
	bookings: ScheduleBooking[];
}

export interface Client {
	name: string;
	phone: string | null;
	email: string;
	bookings_count: number;
	/** Cents received (not prices). */
	total_paid: number;
	/** At least two confirmed bookings. */
	returning: boolean;
	/** Business-local `Y-m-d H:i:s` of the last / next slot-holding booking. */
	last_booking: string | null;
	next_booking: string | null;
}

export type ClientFilter = 'all' | 'returning' | 'unbooked';
export type ClientSort = 'name' | 'count' | 'last' | 'next' | 'paid';
export type SortDirection = 'asc' | 'desc';

export interface ClientListMeta {
	clients: number;
	returning: number;
	/** Business-local `Y-m-d`. */
	today: string;
}

export interface ClientsPage extends PaginatedResponse< Client > {
	count: number;
	current_page: number;
	meta: ClientListMeta;
}

export interface ClientProfileBooking extends Booking {
	upcoming: boolean;
}

export interface ClientProfile {
	client: Client & { first_booking: string; rebook_booking_type_id: number | null };
	bookings: ClientProfileBooking[];
	truncated: boolean;
	today: string;
}

export type PaymentState = 'pending' | 'completed' | 'rejected' | 'refunded' | 'closed';
export type PaymentMethodKey = 'stripe' | 'cash';
export type PaymentPeriod =
	| 'today'
	| 'last_7_days'
	| 'last_30_days'
	| 'this_month'
	| 'last_month'
	| 'all';

export interface PaymentBooking {
	id: number;
	name: string;
	email: string;
	phone: string | null;
	status: BookingStatus;
	amount: number;
	paid_amount: number;
	start_local: string;
	end_local: string;
	booking_type_id: number;
	service: string;
	balance_due: number;
}

export interface PaymentRow {
	id: number;
	amount: number;
	currency: string;
	refunded_amount: number;
	received_amount: number;
	method: PaymentMethodKey;
	status: PaymentStatus;
	state: PaymentState;
	transaction_id: string | null;
	reference: string;
	paid_at: string | null;
	created_at: string;
	occurred_at: string;
	occurred_local: string;
	purpose: 'deposit' | 'full' | 'balance';
	can_mark_paid: boolean;
	booking: PaymentBooking;
}

export interface PaymentList extends PaginatedResponse< PaymentRow > {
	count: number;
	current_page: number;
	today: string;
}

export interface MoneyCount {
	amount: number;
	count: number;
}

export interface PaymentSummary {
	period: { start: string; end: string; days: number; today: string };
	has_any: boolean;
	received: MoneyCount;
	methods: Record< PaymentMethodKey, MoneyCount >;
	chart: { step: number; buckets: { start: string; end: string; amount: number }[] };
	counts: Record< 'all' | PaymentState, number >;
	cash_to_collect: MoneyCount & { items: PaymentRow[] };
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
