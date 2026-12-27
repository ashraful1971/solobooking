import { __, sprintf } from '@wordpress/i18n';
import { formatDate, siteLocale } from '@/lib/format';
import { dayDiff, noonOf } from './time';

/**
 * "Tomorrow at 10:00 AM", "Yesterday at 3:00 PM" or "Mon, Dec 14 at 9:00 AM" relative to today.
 * @param startLocal
 * @param today
 * @param time
 */
export const relativeDayTime = ( startLocal: string, today: string, time: string ): string => {
	const date = startLocal.slice( 0, 10 );
	const offset = dayDiff( date, today );
	let day: string;
	if ( Math.abs( offset ) <= 1 ) {
		const phrase = new Intl.RelativeTimeFormat( siteLocale(), { numeric: 'auto' } ).format(
			offset,
			'day',
		);
		day = phrase.charAt( 0 ).toLocaleUpperCase( siteLocale() ) + phrase.slice( 1 );
	} else {
		day = formatDate( noonOf( date ), { weekday: 'short', month: 'short', day: 'numeric' } );
	}
	return sprintf(
		/* translators: 1: day such as "Tomorrow", 2: time such as "10:00 AM" */
		__( '%1$s at %2$s', 'solo-booking' ),
		day,
		time,
	);
};
