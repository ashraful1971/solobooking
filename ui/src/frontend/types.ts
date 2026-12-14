export interface FrontendConfig {
	rest_url: string;
	nonce: string;
	plugin_url?: string;
	stripe_key?: string | null;
	accept_cash?: boolean;
	accept_card?: boolean;
	redirect_url?: string;
	business_tz?: string;
	timezone_mode?: string;
	currency?: string;
	success_message?: string;
}

export interface ServiceOption {
	id: number | string;
	name: string;
	description?: string | null;
	price: number | string;
	duration: number | string;
	deposit_type?: string;
	deposit_amount?: number | string;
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

export type SlotsByDate = Record< string, string[] >;

export function getConfig(): FrontendConfig {
	return ( window as unknown as { soloBooking: FrontendConfig } ).soloBooking;
}
