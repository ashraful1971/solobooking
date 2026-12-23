const MINUTES_PER_DAY = 1440;

/**
 * "09:30" / "24:00" → minutes since midnight.
 * @param time
 */
export const clockMinutes = ( time: string ): number => {
	const [ hours, minutes ] = time.split( ':' ).map( Number );
	return hours * 60 + ( minutes || 0 );
};

/**
 * Minutes since midnight → "HH:MM", wrapped into one day, for the shared time formatter.
 * @param minutes
 */
export const clockString = ( minutes: number ): string => {
	const wrapped = ( ( minutes % MINUTES_PER_DAY ) + MINUTES_PER_DAY ) % MINUTES_PER_DAY;
	return `${ String( Math.floor( wrapped / 60 ) ).padStart( 2, '0' ) }:${ String(
		wrapped % 60,
	).padStart( 2, '0' ) }`;
};
