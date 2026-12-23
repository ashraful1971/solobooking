import { __, sprintf } from '@wordpress/i18n';
import { formatMoney } from '@/lib/money';
import { safeTimeZone } from '../lib/locale';
import { localDate } from './slots';

export const money = ( cents: number, currency?: string ) => formatMoney( cents, currency );

export const priceLabel = ( cents: number, currency?: string ) =>
	cents > 0 ? money( cents, currency ) : __( 'Free', 'solo-booking' );

export function formatDuration( minutes: number ): string {
	const hours = Math.floor( minutes / 60 );
	const rest = minutes % 60;
	if ( hours === 0 ) {
		/* translators: %d: minutes, e.g. "30 min" */
		return sprintf( __( '%d min', 'solo-booking' ), rest );
	}
	if ( rest === 0 ) {
		/* translators: %d: hours, e.g. "1h" */
		return sprintf( __( '%dh', 'solo-booking' ), hours );
	}
	/* translators: 1: hours, 2: minutes, e.g. "1h 30m" */
	return sprintf( __( '%1$dh %2$dm', 'solo-booking' ), hours, rest );
}

/**
 * A calendar date (YYYY-MM-DD) formatted without zone shifts. Locales come from the caller
 * (read once at boot), so this module never touches the document.
 * @param date
 * @param options
 * @param locale
 */
export function formatDate(
	date: string,
	options: Intl.DateTimeFormatOptions,
	locale: string,
): string {
	const [ y, m, d ] = date.split( '-' ).map( Number );
	return new Intl.DateTimeFormat( locale, { ...options, timeZone: 'UTC' } ).format(
		new Date( Date.UTC( y, m - 1, d, 12 ) ),
	);
}

export const longDate = ( date: string, locale: string ) =>
	formatDate( date, { weekday: 'long', month: 'long', day: 'numeric' }, locale );

export const shortDate = ( date: string, locale: string ) =>
	formatDate( date, { weekday: 'short', month: 'short', day: 'numeric' }, locale );

export function formatTime( ms: number, zone: string, hour12: boolean, locale: string ): string {
	return new Intl.DateTimeFormat( locale, {
		timeZone: safeTimeZone( zone ),
		hour: hour12 ? 'numeric' : '2-digit',
		minute: '2-digit',
		hourCycle: hour12 ? 'h12' : 'h23',
	} ).format( ms );
}

export function formatRange(
	startMs: number,
	endMs: number,
	zone: string,
	hour12: boolean,
	locale: string,
): string {
	const nextDay = localDate( endMs - 1, zone ) !== localDate( startMs, zone );
	const range = `${ formatTime( startMs, zone, hour12, locale ) } – ${ formatTime(
		endMs,
		zone,
		hour12,
		locale,
	) }`;
	return nextDay ? `${ range } ${ __( '(+1 day)', 'solo-booking' ) }` : range;
}
