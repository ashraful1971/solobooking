import { addDays } from './time';

export interface GridCell {
	date: string;
	day: number;
	inMonth: boolean;
}

export interface MonthGrid {
	cells: GridCell[];
	from: string;
	to: string;
}

const pad = ( n: number ) => String( n ).padStart( 2, '0' );

export const monthOf = ( date: string ): string => date.slice( 0, 7 );

export const shiftMonth = ( month: string, by: number ): string => {
	const [ year, m ] = month.split( '-' ).map( Number );
	const index = year * 12 + ( m - 1 ) + by;
	return `${ Math.floor( index / 12 ) }-${ pad( ( index % 12 ) + 1 ) }`;
};

/**
 * Whole weeks covering a month, starting on `weekStart` (0 = Sunday).
 * @param month     "YYYY-MM"
 * @param weekStart
 */
export const monthGrid = ( month: string, weekStart: number ): MonthGrid => {
	const [ year, m ] = month.split( '-' ).map( Number );
	const first = `${ month }-01`;
	const weekday = new Date( Date.UTC( year, m - 1, 1 ) ).getUTCDay();
	const lead = ( weekday - weekStart + 7 ) % 7;
	const length = new Date( Date.UTC( year, m, 0 ) ).getUTCDate();
	const count = 7 * Math.ceil( ( length + lead ) / 7 );
	const cells = Array.from( { length: count }, ( _, index ): GridCell => {
		const date = addDays( first, index - lead );
		return { date, day: Number( date.slice( 8 ) ), inMonth: monthOf( date ) === month };
	} );
	return { cells, from: cells[ 0 ].date, to: cells[ count - 1 ].date };
};
