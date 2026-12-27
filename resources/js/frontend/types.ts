import type { Question } from '@/types/api';

export interface ServiceOption {
	id: number | string;
	name: string;
	description?: string | null;
	price: number;
	duration: number;
	deposit_type?: string;
	deposit_amount?: number;
	tile_color?: string | null;
	questions?: Question[];
	/** Only on a stored booking, which keeps the currency it was made in. */
	currency?: string;
}

export type PaymentChoice = 'stripe' | 'cash';

export interface BookingRequest {
	booking_type_id: string;
	date: string;
	start_time: string;
	name: string;
	phone: string;
	email: string;
	description: string;
	answers: Record< string, string >;
	payment_method: PaymentChoice | '';
	customer_tz: string;
}

export interface BookResult {
	booking_id: number;
	client_secret: string | null;
	status: string;
	manage_token: string;
	start_utc: string;
	end_utc: string;
}

export interface ManagedBooking {
	id: number;
	service_name: string;
	start_local: string;
	end_local: string;
	business_tz: string;
	customer_tz: string | null;
	status: string;
	can_cancel: boolean;
	cancel_cutoff_hours: number;
	business_name: string;
	business_email: string;
	amount?: number;
	paid_amount?: number;
	/** Still owed; 0 once settled, also when a part was refunded, and before the deposit is paid. */
	balance_due: number;
	currency: string;
	payment_method?: PaymentChoice | null;
}

export type SlotsByDate = Record< string, string[] >;

/** One offered time: the business-local values that are submitted, plus its UTC instants. */
export interface SlotRecord {
	businessDate: string;
	startTime: string;
	startMs: number;
	endMs: number;
}

export interface DetailsFields {
	name: string;
	email: string;
	phone: string;
	description: string;
}

export type FieldKey = keyof DetailsFields;

/** A field the visitor fills in: a detail, or a question's answer (`answers.<id>`). */
export type InputKey = FieldKey | `answers.${ string }`;

export type FieldErrors = Partial< Record< InputKey | 'form', string > >;

export function getConfig(): Window[ 'soloBooking' ] {
	return window.soloBooking ?? ( {} as Window[ 'soloBooking' ] );
}
