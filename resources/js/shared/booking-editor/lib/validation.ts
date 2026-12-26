import { __ } from '@wordpress/i18n';

export interface BookingFormValues {
	bookingTypeId: number;
	date: string;
	time: string | null;
	name: string;
	email: string;
	phone: string;
	notes: string;
	/** Answers to the service's questions, by question id. */
	answers: Record< string, string >;
	paidInCash: boolean;
	notify: boolean;
}

export type BookingFormErrors = Partial< Record< 'name' | 'email' | 'phone' | 'time', string > >;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateBookingForm( values: BookingFormValues ): BookingFormErrors {
	const errors: BookingFormErrors = {};
	if ( ! values.name.trim() ) {
		errors.name = __( 'Enter the client name.', 'solo-booking' );
	}
	if ( ! EMAIL.test( values.email.trim() ) ) {
		errors.email = __( 'Enter a valid email address.', 'solo-booking' );
	}
	if ( ! values.phone.trim() ) {
		errors.phone = __( 'Enter a phone number.', 'solo-booking' );
	}
	if ( ! values.time ) {
		errors.time = __( 'Choose a time.', 'solo-booking' );
	}
	return errors;
}
