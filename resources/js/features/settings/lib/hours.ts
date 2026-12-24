import { __, sprintf } from '@wordpress/i18n';
import { formatTime, siteLocale } from '@/lib/format';

export const DAY_KEYS = [
	'sunday',
	'monday',
	'tuesday',
	'wednesday',
	'thursday',
	'friday',
	'saturday',
] as const;
export type DayKey = ( typeof DAY_KEYS )[ number ];
/** Local minutes from midnight; an end of 1440 is midnight. */
export type Range = [ number, number ];
export type WeeklyHours = Record< DayKey, Range[] >;

export const DAY_END = 1440;
export const STEP = 15;
export const DEFAULT_DAY: Range = [ 540, 1020 ];

export const isDayKey = ( value: unknown ): value is DayKey =>
	typeof value === 'string' && ( DAY_KEYS as readonly string[] ).includes( value );

export const emptyWeek = (): WeeklyHours =>
	Object.fromEntries( DAY_KEYS.map( day => [ day, [] ] ) ) as unknown as WeeklyHours;

/**
 * Localized weekday name, e.g. "Monday" (2023-01-01 was a Sunday).
 * @param day
 * @param style
 */
export const dayName = ( day: DayKey, style: 'long' | 'short' = 'long' ): string =>
	new Intl.DateTimeFormat( siteLocale(), { weekday: style, timeZone: 'UTC' } ).format(
		new Date( Date.UTC( 2023, 0, 1 + DAY_KEYS.indexOf( day ) ) ),
	);

export const minutesToClock = ( minutes: number ): string =>
	`${ String( Math.floor( minutes / 60 ) ).padStart( 2, '0' ) }:${ String( minutes % 60 ).padStart(
		2,
		'0',
	) }`;

export const clockToMinutes = ( time: string ): number | null => {
	if ( time === '23:59:59' ) {
		return DAY_END;
	}
	const match = /^(\d{1,2}):(\d{2})/.exec( time );
	if ( ! match ) {
		return null;
	}
	const minutes = Number( match[ 1 ] ) * 60 + Number( match[ 2 ] );
	return minutes <= DAY_END ? minutes : null;
};

export const minutesLabel = ( minutes: number ): string =>
	minutes >= DAY_END ? __( 'Midnight', 'solo-booking' ) : formatTime( minutesToClock( minutes ) );

export const rangesText = ( ranges: Range[] ): string =>
	ranges.length
		? ranges
				.map( ( [ start, end ] ) => `${ minutesLabel( start ) } – ${ minutesLabel( end ) }` )
				.join( ', ' )
		: __( 'Closed', 'solo-booking' );

/**
 * Selectable times in 15-minute steps. Ends run to Midnight; a stored value off the grid stays listed.
 * @param end
 * @param value
 * @param last
 */
export const timeOptions = ( end: boolean, value?: number, last = DAY_END ): number[] => {
	const first = end ? STEP : 0;
	const top = end ? last : last - STEP;
	const values: number[] = [];
	for ( let minutes = first; minutes <= top; minutes += STEP ) {
		values.push( minutes );
	}
	if ( value !== undefined && ! values.includes( value ) ) {
		values.push( value );
		values.sort( ( a, b ) => a - b );
	}
	return values;
};

export interface HoursError {
	day: DayKey;
	index: number;
	edge: 'start' | 'end';
	message: string;
}

/**
 * The first problem in the week, in display order: an end not after its start, then an overlap.
 * @param weekly
 * @param order
 */
export const scheduleError = (
	weekly: WeeklyHours,
	order: readonly DayKey[],
): HoursError | null => {
	for ( const day of order ) {
		const sorted = weekly[ day ]
			.map( ( [ start, end ], index ) => ( { start, end, index } ) )
			.sort( ( a, b ) => a.start - b.start );
		for ( let i = 0; i < sorted.length; i++ ) {
			const range = sorted[ i ];
			if ( range.start >= range.end ) {
				return {
					day,
					index: range.index,
					edge: 'end',
					message: sprintf(
						/* translators: %s: weekday name */
						__( 'Choose an end time after the start time on %s.', 'solo-booking' ),
						dayName( day ),
					),
				};
			}
			if ( i > 0 && range.start < sorted[ i - 1 ].end ) {
				return {
					day,
					index: range.index,
					edge: 'start',
					message: sprintf(
						/* translators: %s: weekday name */
						__(
							'The hours on %s overlap. Choose a later start or an earlier end.',
							'solo-booking',
						),
						dayName( day ),
					),
				};
			}
		}
	}
	return null;
};

/**
 * One more hour after the latest end, else the first gap of the day; null when the day is full.
 * @param ranges
 */
export const addRange = ( ranges: Range[] ): Range[] | null => {
	const sorted = [ ...ranges ].sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
	const start = Math.max( ...sorted.map( range => range[ 1 ] ) ) + 60;
	if ( start < DAY_END ) {
		return [ ...sorted, [ start, Math.min( start + 60, DAY_END ) ] ];
	}
	const gapStarts = [ 0, ...sorted.map( range => range[ 1 ] ) ];
	const gapEnds = [ ...sorted.map( range => range[ 0 ] ), DAY_END ];
	const gap = gapStarts.findIndex( ( from, i ) => gapEnds[ i ] > from );
	if ( gap < 0 ) {
		return null;
	}
	const from = gapStarts[ gap ];
	return [ ...sorted, [ from, Math.min( from + 60, gapEnds[ gap ] ) ] ];
};

export const copyHours = ( weekly: WeeklyHours, from: DayKey, to: DayKey[] ): WeeklyHours => {
	const next = { ...weekly };
	for ( const day of to ) {
		next[ day ] = weekly[ from ].map( range => [ ...range ] as Range );
	}
	return next;
};

export const weeklyTotal = ( weekly: WeeklyHours ): number =>
	DAY_KEYS.reduce(
		( total, day ) =>
			total +
			weekly[ day ].reduce( ( sum, [ start, end ] ) => sum + Math.max( 0, end - start ), 0 ),
		0,
	);

export const weekdayPreset = (): WeeklyHours => {
	const week = emptyWeek();
	for ( const day of [ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday' ] as const ) {
		week[ day ] = [ [ ...DEFAULT_DAY ] ];
	}
	return week;
};

export const sameWeek = ( a: WeeklyHours, b: WeeklyHours ): boolean =>
	DAY_KEYS.every( day => {
		const left = [ ...a[ day ] ].sort( ( x, y ) => x[ 0 ] - y[ 0 ] || x[ 1 ] - y[ 1 ] );
		const right = [ ...b[ day ] ].sort( ( x, y ) => x[ 0 ] - y[ 0 ] || x[ 1 ] - y[ 1 ] );
		return (
			left.length === right.length &&
			left.every( ( range, i ) => range[ 0 ] === right[ i ][ 0 ] && range[ 1 ] === right[ i ][ 1 ] )
		);
	} );
