import { __ } from '@wordpress/i18n';
import { fixedOffsetMinutes } from '@/lib/timezone';

export const SHORT_ZONES = [
	'America/Los_Angeles',
	'America/New_York',
	'Europe/London',
	'Europe/Paris',
	'Asia/Dhaka',
	'Asia/Tokyo',
	'Australia/Sydney',
	'UTC',
];

export interface ZoneOption {
	value: string;
	label: string;
}

const pad = ( n: number ) => String( n ).padStart( 2, '0' );

function fixedLabel( minutes: number ): string {
	const abs = Math.abs( minutes );
	return minutes === 0
		? 'UTC'
		: `UTC${ minutes < 0 ? '-' : '+' }${ pad( Math.floor( abs / 60 ) ) }:${ pad( abs % 60 ) }`;
}

export function isValidZone( zone: string ): boolean {
	if ( ! zone ) {
		return false;
	}
	if ( fixedOffsetMinutes( zone ) !== null ) {
		return true;
	}
	try {
		new Intl.DateTimeFormat( 'en-US', { timeZone: zone } );
		return true;
	} catch {
		return false;
	}
}

export function cityName( zone: string ): string {
	const fixed = fixedOffsetMinutes( zone );
	if ( fixed !== null ) {
		return fixedLabel( fixed );
	}
	if ( zone === 'UTC' || zone === 'Etc/UTC' ) {
		return 'UTC';
	}
	// POSIX-style Etc/GMT+5 means UTC-5.
	const etc = /^Etc\/GMT([+-])(\d{1,2})$/.exec( zone );
	if ( etc ) {
		return fixedLabel( ( etc[ 1 ] === '+' ? -1 : 1 ) * Number( etc[ 2 ] ) * 60 );
	}
	return ( zone.split( '/' ).pop() ?? zone ).replace( /_/g, ' ' );
}

/**
 * "GMT-5" style offset of a zone at an instant; fixed offsets read "UTC+05:30".
 * @param zone
 * @param ms
 * @param locale
 */
export function offsetLabel( zone: string, ms: number, locale = 'en' ): string {
	const fixed = fixedOffsetMinutes( zone );
	if ( fixed !== null ) {
		return fixedLabel( fixed );
	}
	try {
		return (
			new Intl.DateTimeFormat( locale, { timeZone: zone, timeZoneName: 'shortOffset' } )
				.formatToParts( ms )
				.find( part => part.type === 'timeZoneName' )?.value ?? ''
		);
	} catch {
		return '';
	}
}

/**
 * Business zone, browser zone, then the V8 short list; de-duplicated, invalid zones dropped.
 * @param business
 * @param browser
 */
export function zoneOptions( business: string, browser: string ): ZoneOption[] {
	const seen = new Set< string >();
	const options: ZoneOption[] = [];
	for ( const zone of [ business, browser, ...SHORT_ZONES ] ) {
		if ( seen.has( zone ) || ! isValidZone( zone ) ) {
			continue;
		}
		seen.add( zone );
		const name = fixedOffsetMinutes( zone ) !== null ? cityName( zone ) : zone.replace( /_/g, ' ' );
		const suffixes = [
			zone === business ? __( 'Business time', 'solo-booking' ) : '',
			zone === browser ? __( 'Your time', 'solo-booking' ) : '',
		].filter( Boolean );
		options.push( { value: zone, label: [ name, ...suffixes ].join( ' · ' ) } );
	}
	return options;
}

/**
 * True when the locale writes times with a 12-hour clock.
 * @param locale
 */
export function defaultHour12( locale: string ): boolean {
	try {
		const options = new Intl.DateTimeFormat( locale, { hour: 'numeric' } ).resolvedOptions() as {
			hourCycle?: string;
		};
		const cycle = options.hourCycle;
		return cycle === 'h11' || cycle === 'h12';
	} catch {
		return true;
	}
}
