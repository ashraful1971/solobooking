export interface BookingPageSummary {
	id: number;
	title: string;
	url: string;
	edit_url: string | null;
}

export interface SetupService {
	id: number;
	name: string;
	/** Minutes. */
	duration: number;
	/** Minor units. */
	price: number;
}

export interface SetupStatus {
	has_service: boolean;
	has_availability: boolean;
	has_booking_page: boolean;
	has_bookings: boolean;
	payments_ready: boolean;
	payments_blocked: boolean;
	accepts_cash: boolean;
	booking_page: BookingPageSummary | null;
	profile: { business_name: string; owner_name: string };
	hours: { weekdays: number; timezone: string };
	services: { total_count: number; active_count: number; preview: SetupService[] };
}

export interface PublishResult extends BookingPageSummary {
	created: boolean;
}
