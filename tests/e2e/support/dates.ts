export interface Day {
	iso: string;
	label: string;
}

/** A calendar day `daysAhead` from today in UTC (the fixture business timezone). */
export function dayAhead( daysAhead: number ): Day {
	const date = new Date();
	date.setUTCDate( date.getUTCDate() + daysAhead );
	return {
		iso: date.toISOString().slice( 0, 10 ),
		label: new Intl.DateTimeFormat( 'en-US', { dateStyle: 'full', timeZone: 'UTC' } ).format( date ),
	};
}

export function monthsFromNow( day: Day ): number {
	const now = new Date();
	const [ year, month ] = day.iso.split( '-' ).map( Number );
	return ( year - now.getUTCFullYear() ) * 12 + ( month - 1 - now.getUTCMonth() );
}
