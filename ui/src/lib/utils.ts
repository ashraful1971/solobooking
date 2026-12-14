import { clsx, type ClassValue } from 'clsx';
import { format, parse } from 'date-fns';
import { twMerge } from 'tailwind-merge';
import { formatDate, formatTime, formatTimeRange } from './format';

export function cn( ...inputs: ClassValue[] ): string {
	return twMerge( clsx( inputs ) );
}

export function prettyDate( dateString: string ): string {
	return formatDate( dateString );
}

export function generateTimeSlots(
	start: string,
	end: string,
	interval: number | string,
	buffer: number | string = 0,
): string[] {
	const timeSlots: string[] = [];
	const startTime = parse( start, 'HH:mm:ss', new Date() );
	const endTime = parse( end, 'HH:mm:ss', new Date() );

	while ( startTime <= endTime ) {
		const slot = format( startTime, 'HH:mm:ss' );
		startTime.setMinutes( startTime.getMinutes() + parseInt( String( interval ) ) );
		if ( startTime <= endTime ) {
			timeSlots.push( slot );
		}
		startTime.setMinutes( startTime.getMinutes() + parseInt( String( buffer ) ) );
	}

	return timeSlots;
}

export function compareTimeString(
	first: string,
	second: string,
): { greater: () => boolean; less: () => boolean; equal: () => boolean } {
	const firstTime = parse( first, 'HH:mm:ss', new Date() );
	const secondTime = parse( second, 'HH:mm:ss', new Date() );
	return {
		greater: () => firstTime > secondTime,
		less: () => firstTime < secondTime,
		equal: () => firstTime.getTime() === secondTime.getTime(),
	};
}

export function convertTo12HourFormat( timeString: string ): string {
	return formatTime( timeString );
}

export function convertTo12HourTimeRangeFormat( timeRangeString: string ): string {
	const [ startTime, endTime ] = timeRangeString.split( '-' );
	return formatTimeRange( startTime, endTime );
}

export function getFormattedDate( date: Date | string ): string {
	return format( new Date( date ), 'yyyy-MM-dd' );
}
