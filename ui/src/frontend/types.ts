export interface ServiceOption {
	id: number | string;
	name: string;
	description?: string | null;
	price: number;
	duration: number;
	deposit_type?: string;
	deposit_amount?: number;
}

export type PaymentChoice = 'stripe' | 'cash';

export interface FormValues {
	booking_type_id: string;
	date: string;
	start_time: string;
	name: string;
	phone: string;
	email: string;
	description: string;
	payment_method: PaymentChoice | '';
	customer_tz: string;
}

export type FieldName =
	| 'booking_type_id'
	| 'start_time'
	| 'name'
	| 'phone'
	| 'email'
	| 'payment_method';

export interface Confirmation {
	service: string;
	date: string;
	startTime: string;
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
}

export type SlotsByDate = Record< string, string[] >;

export function getConfig(): Window[ 'soloBooking' ] {
	return window.soloBooking;
}
