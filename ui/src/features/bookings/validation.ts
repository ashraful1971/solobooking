import { __ } from '@wordpress/i18n';
import type { NewBookingValues } from './api';

export type NewBookingErrors = Partial<
	Record< 'booking_type_id' | 'start_time' | 'name' | 'email' | 'phone', string >
>;

export function validateNewBooking( values: Partial< NewBookingValues > ): NewBookingErrors {
	const errors: NewBookingErrors = {};
	if ( ! values.booking_type_id ) {
		errors.booking_type_id = __( 'Choose a service.', 'solo-booking' );
	}
	if ( ! values.date || ! values.start_time ) {
		errors.start_time = __( 'Pick a date and a time.', 'solo-booking' );
	}
	if ( ! values.name?.trim() ) {
		errors.name = __( 'Enter the client name.', 'solo-booking' );
	}
	if ( ! values.phone?.trim() ) {
		errors.phone = __( 'Enter a phone number.', 'solo-booking' );
	}
	if ( ! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( values.email?.trim() ?? '' ) ) {
		errors.email = __( 'Enter a valid email address.', 'solo-booking' );
	}
	return errors;
}
