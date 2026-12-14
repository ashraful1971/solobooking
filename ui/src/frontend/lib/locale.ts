import { getConfig } from '../types';

export function getLocale(): string {
	const lang = document.documentElement.lang || navigator.language || 'en-US';
	try {
		return Intl.getCanonicalLocales( lang.replace( '_', '-' ) )[ 0 ];
	} catch {
		return 'en-US';
	}
}

export function formatMoney( cents: number ): string {
	const currency = getConfig().currency || 'USD';
	try {
		return new Intl.NumberFormat( getLocale(), { style: 'currency', currency } ).format(
			cents / 100,
		);
	} catch {
		return new Intl.NumberFormat( getLocale(), { style: 'currency', currency: 'USD' } ).format(
			cents / 100,
		);
	}
}

// Formats a YYYY-MM-DD calendar day without any timezone shifting.
export function formatCalendarDay(
	isoDate: string,
	options: Intl.DateTimeFormatOptions = { dateStyle: 'full' },
): string {
	const [ year, month, day ] = isoDate.split( '-' ).map( Number );
	return new Intl.DateTimeFormat( getLocale(), { ...options, timeZone: 'UTC' } ).format(
		new Date( Date.UTC( year, month - 1, day ) ),
	);
}

export function formatInstant(
	instant: Date,
	timeZone: string,
	options: Intl.DateTimeFormatOptions,
): string {
	return new Intl.DateTimeFormat( getLocale(), {
		...options,
		timeZone: safeTimeZone( timeZone ),
	} ).format( instant );
}

// Intl accepts IANA names; WordPress may also hand us a fixed offset like "+05:30".
export function safeTimeZone( timeZone: string ): string {
	try {
		new Intl.DateTimeFormat( 'en-US', { timeZone } );
		return timeZone;
	} catch {
		return 'UTC';
	}
}
