import { __, _n, sprintf } from '@wordpress/i18n';

export const hoursLabel = ( hours: number ): string =>
	sprintf(
		/* translators: %d: number of hours */
		_n( '%d hour', '%d hours', hours, 'solo-booking' ),
		hours,
	);

export const hoursBeforeLabel = ( hours: number ): string =>
	sprintf(
		/* translators: %d: number of hours */
		_n( '%d hour before', '%d hours before', hours, 'solo-booking' ),
		hours,
	);

const daysLabel = ( days: number ): string =>
	days === 14
		? __( '2 weeks', 'solo-booking' )
		: sprintf(
				/* translators: %d: number of days */
				_n( '%d day', '%d days', days, 'solo-booking' ),
				days,
		  );

export const noticeOptions = () =>
	[ 1, 2, 4, 12, 24, 48 ].map( n => ( { value: String( n ), label: hoursLabel( n ) } ) );

export const advanceOptions = () =>
	[ 14, 30, 60, 90, 180 ].map( n => ( { value: String( n ), label: daysLabel( n ) } ) );

export const bufferOptions = () =>
	[ 0, 5, 10, 15, 30 ].map( n => ( {
		value: String( n ),
		label: n
			? sprintf(
					/* translators: %d: minutes */
					__( '%d min', 'solo-booking' ),
					n,
			  )
			: __( 'None', 'solo-booking' ),
	} ) );

export const cutoffOptions = () =>
	[ 0, 1, 2, 12, 24, 48, 72 ].map( n => ( {
		value: String( n ),
		label: n ? hoursBeforeLabel( n ) : __( 'Any time before the appointment', 'solo-booking' ),
	} ) );

export const reminderOptions = () =>
	[ 0, 1, 2, 12, 24, 48 ].map( n => ( {
		value: String( n ),
		label: n ? hoursBeforeLabel( n ) : __( 'Off', 'solo-booking' ),
	} ) );

export const storedHoursLabel = ( value: string ) => hoursLabel( Number( value ) || 0 );
export const storedDaysLabel = ( value: string ) => daysLabel( Number( value ) || 0 );
