import { getConfig } from '../types';
import { zoneOffsetMs } from '@/lib/timezone';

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

export function displayTimeZone(): string {
	return timeDisplay() === 'customer' ? customerTimeZone() : businessTimeZone();
}
