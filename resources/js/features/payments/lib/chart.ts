import { __, _n, sprintf } from '@wordpress/i18n';
import { addDays, formatWallDate } from '@/lib/dates';

export interface Bucket {
	start: string;
	end: string;
	amount: number;
}

const short = ( ymd: string ) => formatWallDate( ymd, { month: 'short', day: 'numeric' } );

/**
 * "Dec 2" or "Dec 2 – Dec 3".
 * @param bucket
 */
export const bucketLabel = ( bucket: Pick< Bucket, 'start' | 'end' > ): string =>
	bucket.start === bucket.end
		? short( bucket.start )
		: `${ short( bucket.start ) } – ${ short( bucket.end ) }`;

/**
 * Under five days every bar is labelled; otherwise first, middle and last day.
 * @param start
 * @param days
 * @param buckets
 */
export function axisLabels( start: string, days: number, buckets: Bucket[] ): string[] {
	if ( days < 5 ) {
		return buckets.map( bucket => short( bucket.start ) );
	}
	return [ start, addDays( start, Math.floor( days / 2 ) ), addDays( start, days - 1 ) ].map(
		short,
	);
}

export const chartHint = ( step: number ): string =>
	step === 1
		? __( 'Daily totals', 'solo-booking' )
		: sprintf(
				/* translators: %d: number of days each bar covers */
				_n( '%d-day totals', '%d-day totals', step, 'solo-booking' ),
				step,
		  );

/**
 * Bar heights as a percentage of the tallest bar.
 * @param buckets
 */
export function barHeights( buckets: Bucket[] ): number[] {
	const max = Math.max( 1, ...buckets.map( bucket => bucket.amount ) );
	return buckets.map( bucket => ( 100 * bucket.amount ) / max );
}
