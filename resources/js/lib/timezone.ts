// Shared by the admin and the customer form; pure, no UI or config access.
const OFFSET_PATTERN = /^([+-])(\d{2}):?(\d{2})$/;

export function fixedOffsetMinutes( timeZone: string ): number | null {
	const match = OFFSET_PATTERN.exec( timeZone );
	if ( ! match ) {
		return null;
	}
	const minutes = Number( match[ 2 ] ) * 60 + Number( match[ 3 ] );
	return match[ 1 ] === '-' ? -minutes : minutes;
}

export function zoneOffsetMs( timestamp: number, timeZone: string ): number {
	const fixed = fixedOffsetMinutes( timeZone );
	if ( fixed !== null ) {
		return fixed * 60000;
	}
	const parts = new Intl.DateTimeFormat( 'en-US', {
		timeZone,
		hourCycle: 'h23',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric',
	} ).formatToParts( new Date( timestamp ) );
	const get = ( type: string ) => Number( parts.find( p => p.type === type )?.value );
	const asUtc = Date.UTC(
		get( 'year' ),
		get( 'month' ) - 1,
		get( 'day' ),
		get( 'hour' ),
		get( 'minute' ),
		get( 'second' ),
	);
	return asUtc - Math.floor( timestamp / 1000 ) * 1000;
}
