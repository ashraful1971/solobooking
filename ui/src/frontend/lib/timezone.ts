import { formatInstant, getLocale, safeTimeZone } from './locale';
import { getConfig } from '../types';

const OFFSET_PATTERN = /^([+-])(\d{2}):?(\d{2})$/;

function fixedOffsetMinutes( timeZone: string ): number | null {
	const match = OFFSET_PATTERN.exec( timeZone );
	if ( ! match ) {
		return null;
	}
	const minutes = Number( match[ 2 ] ) * 60 + Number( match[ 3 ] );
	return match[ 1 ] === '-' ? -minutes : minutes;
}

function zoneOffsetMs( timestamp: number, timeZone: string ): number {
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

// The instant at which the wall clock in `timeZone` reads `date` `time`.
export function wallTimeToInstant( date: string, time: string, timeZone: string ): Date {
	const [ year, month, day ] = date.split( '-' ).map( Number );
	const [ hour, minute, second ] = time.split( ':' ).map( Number );
	const wallAsUtc = Date.UTC( year, month - 1, day, hour, minute, second || 0 );
	let guess = wallAsUtc - zoneOffsetMs( wallAsUtc, timeZone );
	guess = wallAsUtc - zoneOffsetMs( guess, timeZone );
	return new Date( guess );
}

export function customerTimeZone(): string {
	return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function businessTimeZone(): string {
	return getConfig().business_tz || 'UTC';
}

export type TimeDisplay = 'business' | 'customer';

export function timeDisplay(): TimeDisplay {
	const sameZone = customerTimeZone() === businessTimeZone();
	return getConfig().timezone_mode === 'customer' && ! sameZone ? 'customer' : 'business';
}

export function differsFromBusiness(): boolean {
	const business = businessTimeZone();
	const customer = customerTimeZone();
	if ( business === customer ) {
		return false;
	}
	const now = Date.now();
	return zoneOffsetMs( now, business ) !== zoneOffsetMs( now, customer );
}

export function displayTimeZone(): string {
	return timeDisplay() === 'customer' ? customerTimeZone() : businessTimeZone();
}

export function timeZoneLabel( timeZone: string, at: Date = new Date() ): string {
	const abbreviation = new Intl.DateTimeFormat( getLocale(), {
		timeZone: safeTimeZone( timeZone ),
		timeZoneName: 'short',
	} )
		.formatToParts( at )
		.find( part => part.type === 'timeZoneName' )?.value;
	if ( fixedOffsetMinutes( timeZone ) !== null ) {
		return abbreviation || timeZone;
	}
	const name = timeZone.replace( /_/g, ' ' );
	return abbreviation ? `${ name } (${ abbreviation })` : name;
}

export interface SlotTimes {
	start: Date;
	end: Date;
}

export function slotTimes( date: string, slot: string ): SlotTimes {
	const [ from, to ] = slot.split( '-' );
	const business = businessTimeZone();
	return {
		start: wallTimeToInstant( date, from, business ),
		end: wallTimeToInstant( date, to, business ),
	};
}

export function formatTime( instant: Date, timeZone: string ): string {
	return formatInstant( instant, timeZone, { timeStyle: 'short' } );
}

export function formatTimeRange( times: SlotTimes, timeZone: string ): string {
	return `${ formatTime( times.start, timeZone ) } – ${ formatTime( times.end, timeZone ) }`;
}

export function formatDay( instant: Date, timeZone: string ): string {
	return formatInstant( instant, timeZone, { dateStyle: 'full' } );
}

export { getLocale };
