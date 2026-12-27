import { __, _n, sprintf } from '@wordpress/i18n';
import { formatDuration } from '@/lib/format';
import type { DashboardBooking } from '../types';
import { minutesBetween } from './time';

export const greetingFor = ( minutes: number ): string => {
	if ( minutes < 720 ) {
		return __( 'Good morning', 'solo-booking' );
	}
	return minutes < 1080
		? __( 'Good afternoon', 'solo-booking' )
		: __( 'Good evening', 'solo-booking' );
};

export const firstName = ( name: string ): string => name.trim().split( /\s+/ )[ 0 ] ?? '';

export const durationOf = ( booking: DashboardBooking ): number =>
	minutesBetween( booking.start_utc, booking.end_utc );

export const bookedMinutes = ( bookings: DashboardBooking[] ): number =>
	bookings.reduce( ( total, booking ) => total + durationOf( booking ), 0 );

export const daySummary = ( bookings: DashboardBooking[] ): string => {
	if ( bookings.length === 0 ) {
		return __( 'No bookings scheduled for today', 'solo-booking' );
	}
	return sprintf(
		/* translators: 1: number of bookings today, 2: total time, e.g. "2h 30m" */
		_n(
			'%1$d booking today · %2$s with clients',
			'%1$d bookings today · %2$s with clients',
			bookings.length,
			'solo-booking',
		),
		bookings.length,
		formatDuration( bookedMinutes( bookings ) ),
	);
};
