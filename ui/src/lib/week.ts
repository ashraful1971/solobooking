export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const DAY_KEYS = [ 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday' ];

export function weekStartsOn(): WeekStart {
	const value = Number( window.soloBooking?.start_of_week ?? 0 );
	return Number.isInteger( value ) && value >= 0 && value <= 6 ? ( value as WeekStart ) : 0;
}

export function orderedDayKeys( start: number = weekStartsOn() ): string[] {
	return [ ...DAY_KEYS.slice( start ), ...DAY_KEYS.slice( 0, start ) ];
}
