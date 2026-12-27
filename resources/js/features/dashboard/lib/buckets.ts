import type { StatisticsDay } from '../types';

export const MAX_BUCKETS = 8;

export interface Bucket {
	start: string;
	end: string;
	bookings: number;
	received: number;
}

/**
 * Collapse a long period into at most eight evenly sized groups for the mini charts.
 * @param days
 * @param max
 */
export const bucketDays = ( days: StatisticsDay[], max = MAX_BUCKETS ): Bucket[] => {
	const count = Math.min( days.length, max );
	return Array.from( { length: count }, ( _, index ) => {
		const chunk = days.slice(
			Math.floor( ( index * days.length ) / count ),
			Math.floor( ( ( index + 1 ) * days.length ) / count ),
		);
		return {
			start: chunk[ 0 ].date,
			end: chunk[ chunk.length - 1 ].date,
			bookings: chunk.reduce( ( sum, day ) => sum + day.bookings, 0 ),
			received: chunk.reduce( ( sum, day ) => sum + day.received, 0 ),
		};
	} );
};

export const barHeights = ( buckets: Bucket[] ): number[] => {
	const peak = Math.max( ...buckets.map( bucket => bucket.bookings ), 1 );
	return buckets.map( bucket => ( 100 * bucket.bookings ) / peak );
};
