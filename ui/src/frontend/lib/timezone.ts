import { formatInstant, getLocale } from './locale';
import { getConfig } from '../types';
import { fixedOffsetMinutes, zoneOffsetMs } from '@/lib/timezone';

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

function zoneDisplayName( timeZone: string, at: Date ): string | undefined {
	for ( const style of [ 'longGeneric', 'long' ] as const ) {
		const name = new Intl.DateTimeFormat( getLocale(), { timeZone, timeZoneName: style } )
			.formatToParts( at )
			.find( part => part.type === 'timeZoneName' )?.value;
		if ( name ) {
			return name;
		}
	}
	return undefined;
}

export function timeZoneLabel( timeZone: string, at: Date = new Date() ): string {
	const fixed = fixedOffsetMinutes( timeZone );
	if ( fixed !== null ) {
		const abs = Math.abs( fixed );
		const pad = ( n: number ) => String( n ).padStart( 2, '0' );
		return fixed === 0
			? 'UTC'
			: `UTC${ fixed < 0 ? '-' : '+' }${ pad( Math.floor( abs / 60 ) ) }:${ pad( abs % 60 ) }`;
	}
	if ( timeZone === 'UTC' || timeZone === 'Etc/UTC' ) {
		return 'UTC';
	}
	const city = timeZone.split( '/' ).pop()?.replace( /_/g, ' ' ) ?? timeZone;
	let name: string | undefined;
	try {
		name = zoneDisplayName( timeZone, at );
	} catch {
		name = undefined;
	}
	if ( ! name || name === city ) {
		return city;
	}
	return name.includes( city ) ? name : `${ name } (${ city })`;
}

export interface SlotTimes {
	start: Date;
	end: Date;
}

const nextDate = ( date: string ): string => {
	const [ year, month, day ] = date.split( '-' ).map( Number );
	return new Date( Date.UTC( year, month - 1, day + 1 ) ).toISOString().slice( 0, 10 );
};

export function slotTimes( date: string, slot: string ): SlotTimes {
	const [ from, to ] = slot.split( '-' );
	const business = businessTimeZone();
	return {
		start: wallTimeToInstant( date, from, business ),
		// A slot that ends at midnight reads "23:00:00-00:00:00": its end is on the next day.
		end: wallTimeToInstant( to && to <= from ? nextDate( date ) : date, to, business ),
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
