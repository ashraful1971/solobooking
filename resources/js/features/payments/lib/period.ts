import { __ } from '@wordpress/i18n';
import { wallDate } from '@/lib/dates';
import { siteLocale } from '@/lib/format';
import type { PaymentPeriod } from '@/types/api';

export type PresetKey = Exclude< PaymentPeriod, 'today' >;

export type PeriodChoice = { key: PresetKey } | { key: 'custom'; from: string; to: string };

export const DEFAULT_PERIOD: PeriodChoice = { key: 'last_30_days' };
export const MAX_RANGE_DAYS = 366;

const PRESETS: PresetKey[] = [ 'last_7_days', 'last_30_days', 'this_month', 'last_month', 'all' ];

export const periodLabel = ( key: PresetKey | 'custom' ): string =>
	( {
		last_7_days: __( 'Last 7 days', 'solo-booking' ),
		last_30_days: __( 'Last 30 days', 'solo-booking' ),
		this_month: __( 'This month', 'solo-booking' ),
		last_month: __( 'Last month', 'solo-booking' ),
		all: __( 'All time', 'solo-booking' ),
		custom: __( 'Custom dates', 'solo-booking' ),
	} )[ key ];

export const presetKeys = (): PresetKey[] => PRESETS;

export const periodParams = ( period: PeriodChoice ): Record< string, string > =>
	period.key === 'custom' ? { from: period.from, to: period.to } : { period: period.key };

const isDate = ( value: string | null ): value is string =>
	!! value && /^\d{4}-\d{2}-\d{2}$/.test( value ) && ! isNaN( wallDate( value ).getTime() );

const daysBetween = ( from: string, to: string ): number =>
	Math.round( ( wallDate( to ).getTime() - wallDate( from ).getTime() ) / 86400000 ) + 1;

/**
 * The server's custom-range rules, checked before the request.
 * @param from
 * @param to
 */
export function rangeError( from: string, to: string ): string | null {
	if ( ! isDate( from ) || ! isDate( to ) ) {
		return __( 'Choose a start and an end date.', 'solo-booking' );
	}
	if ( to < from ) {
		return __( 'Choose an end date on or after the start date.', 'solo-booking' );
	}
	if ( daysBetween( from, to ) > MAX_RANGE_DAYS ) {
		return __( 'Choose a range of up to 366 days.', 'solo-booking' );
	}
	return null;
}

/**
 * The dashboard's "View breakdown" link: `?range=<preset|custom>[&from=&to=]`.
 * @param params
 */
export function periodFromSearch( params: URLSearchParams ): PeriodChoice {
	const range = params.get( 'range' ) ?? '';
	if ( ( PRESETS as string[] ).includes( range ) ) {
		return { key: range as PresetKey };
	}
	const from = params.get( 'from' ) ?? '';
	const to = params.get( 'to' ) ?? '';
	if ( range === 'custom' && rangeError( from, to ) === null ) {
		return { key: 'custom', from, to };
	}
	return DEFAULT_PERIOD;
}

/**
 * "Nov 17 – Dec 16, 2026" (one day: "Dec 16, 2026").
 * @param start
 * @param end
 */
export function rangeLabel( start: string, end: string ): string {
	const format = new Intl.DateTimeFormat( siteLocale(), {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
	} ) as Intl.DateTimeFormat & { formatRange: ( from: Date, to: Date ) => string };
	return start === end
		? format.format( wallDate( start ) )
		: format.formatRange( wallDate( start ), wallDate( end ) );
}
