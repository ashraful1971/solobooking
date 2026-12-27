import { __ } from '@wordpress/i18n';
import { siteLocale } from '@/lib/format';
import type { StatisticsQuery, StatisticsRange } from '../types';
import { dayDiff, noonOf } from './time';

export const DEFAULT_RANGE: StatisticsRange = 'last_7_days';
export const MAX_CUSTOM_DAYS = 366;

export const RANGES: StatisticsRange[] = [
	'last_7_days',
	'last_30_days',
	'this_month',
	'last_month',
	'custom',
];

export const rangeLabel = ( range: StatisticsRange ): string =>
	( {
		last_7_days: __( 'Last 7 days', 'solo-booking' ),
		last_30_days: __( 'Last 30 days', 'solo-booking' ),
		this_month: __( 'This month', 'solo-booking' ),
		last_month: __( 'Last month', 'solo-booking' ),
		custom: __( 'Custom dates', 'solo-booking' ),
	} )[ range ];

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export const validCustom = ( from: string, to: string, today: string ): boolean =>
	ISO.test( from ) &&
	ISO.test( to ) &&
	from <= to &&
	to <= today &&
	dayDiff( to, from ) + 1 <= MAX_CUSTOM_DAYS;

/**
 * Query string → statistics query. Anything unknown or inconsistent falls back to the default.
 * @param params
 * @param today
 */
export const queryFromParams = ( params: URLSearchParams, today: string ): StatisticsQuery => {
	const range = params.get( 'range' ) as StatisticsRange | null;
	if ( range === 'custom' ) {
		const from = params.get( 'from' ) ?? '';
		const to = params.get( 'to' ) ?? '';
		return validCustom( from, to, today ) ? { range, from, to } : { range: DEFAULT_RANGE };
	}
	return range && RANGES.includes( range ) ? { range } : { range: DEFAULT_RANGE };
};

export const paramsFromQuery = ( query: StatisticsQuery ): Record< string, string > => {
	if ( query.range === DEFAULT_RANGE ) {
		return {};
	}
	return query.range === 'custom'
		? { range: 'custom', from: query.from ?? '', to: query.to ?? '' }
		: { range: query.range };
};

/**
 * "Dec 10 – 16" in the site locale.
 * @param start
 * @param end
 */
export const dateSpan = ( start: string, end: string ): string => {
	const format = new Intl.DateTimeFormat( siteLocale(), { month: 'short', day: 'numeric' } );
	const range = format as Intl.DateTimeFormat & {
		formatRange: ( from: Date, to: Date ) => string;
	};
	return start === end
		? format.format( noonOf( start ) )
		: range.formatRange( noonOf( start ), noonOf( end ) );
};
