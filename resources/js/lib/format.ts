import { __, sprintf } from '@wordpress/i18n';

const DEFAULT_LOCALE = 'en-US';

export function siteLocale(): string {
	const lang = document.documentElement.lang || navigator.language || DEFAULT_LOCALE;
	try {
		return Intl.getCanonicalLocales( lang )[ 0 ];
	} catch {
		return DEFAULT_LOCALE;
	}
}

// Date-only strings (YYYY-MM-DD) are parsed as UTC midnight by JS; anchoring
// them to local midnight avoids an off-by-one day west of UTC.
function toDate( value: string | Date ): Date {
	if ( value instanceof Date ) {
		return value;
	}
	return new Date( value.length === 10 ? `${ value }T00:00:00` : value.replace( ' ', 'T' ) );
}

export function formatDate( value: string | Date, options?: Intl.DateTimeFormatOptions ): string {
	return new Intl.DateTimeFormat( siteLocale(), options ?? { dateStyle: 'medium' } ).format(
		toDate( value ),
	);
}

export function formatTime( time: string ): string {
	const [ hours, minutes ] = time.split( ':' ).map( Number );
	const date = new Date( 2000, 0, 1, hours, minutes || 0 );
	return new Intl.DateTimeFormat( siteLocale(), { timeStyle: 'short' } ).format( date );
}

export function formatTimeRange( start: string, end: string ): string {
	return `${ formatTime( start ) } – ${ formatTime( end ) }`;
}

export function formatCurrency( cents: number, currency: string ): string {
	try {
		const amount = Number.isFinite( cents ) ? cents : 0;
		// Whole amounts read "$150"; anything with minor units keeps them ("$12.50").
		return new Intl.NumberFormat( siteLocale(), {
			style: 'currency',
			currency,
			...( amount % 100 === 0 ? { minimumFractionDigits: 0 } : {} ),
		} ).format( amount / 100 );
	} catch {
		return `${ currency } ${ ( cents / 100 ).toFixed( 2 ) }`;
	}
}

export function formatDuration( minutes: number ): string {
	const hours = Math.floor( minutes / 60 );
	const rest = minutes % 60;
	if ( hours === 0 ) {
		return sprintf(
			/* translators: %d: minutes, e.g. "45m" */
			__( '%dm', 'solo-booking' ),
			rest,
		);
	}
	if ( rest === 0 ) {
		return sprintf(
			/* translators: %d: hours, e.g. "1h" */
			__( '%dh', 'solo-booking' ),
			hours,
		);
	}
	return sprintf(
		/* translators: 1: hours, 2: minutes, e.g. "1h 30m" */
		__( '%1$dh %2$dm', 'solo-booking' ),
		hours,
		rest,
	);
}
