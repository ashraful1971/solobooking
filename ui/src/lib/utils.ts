import { clsx, type ClassValue } from 'clsx';
import { format, parse } from 'date-fns';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function getBaseURL(): string {
  return window.location.href.split('wp-admin')[0];
}

export function prettyDate(dateString: string): string {
  // Date-only strings (YYYY-MM-DD) are parsed as UTC midnight by JS spec.
  // Appending T00:00:00 forces local-timezone parsing, avoiding off-by-one day
  // for users in negative UTC offset zones.
  const d = dateString.length === 10
    ? new Date(dateString + 'T00:00:00')
    : new Date(dateString);
  return format(d, 'MMM dd, yyyy');
}

export function capitalizeFirstLetter(string: string): string {
  if (string.length === 0) return string;
  return string[0].toUpperCase() + string.slice(1);
}

export function generateTimeSlots(
  start: string,
  end: string,
  interval: number | string,
  buffer: number | string = 0,
): string[] {
  const timeSlots: string[] = [];
  const startTime = parse(start, 'HH:mm:ss', new Date());
  const endTime = parse(end, 'HH:mm:ss', new Date());

  while (startTime <= endTime) {
    const slot = format(startTime, 'HH:mm:ss');
    startTime.setMinutes(startTime.getMinutes() + parseInt(String(interval)));
    if (startTime <= endTime) {
      timeSlots.push(slot);
    }
    startTime.setMinutes(startTime.getMinutes() + parseInt(String(buffer)));
  }

  return timeSlots;
}

export function compareTimeString(
  first: string,
  second: string,
): { greater: () => boolean; less: () => boolean; equal: () => boolean } {
  const firstTime = parse(first, 'HH:mm:ss', new Date());
  const secondTime = parse(second, 'HH:mm:ss', new Date());
  return {
    greater: () => firstTime > secondTime,
    less: () => firstTime < secondTime,
    equal: () => firstTime.getTime() === secondTime.getTime(),
  };
}

export function convertTo12HourFormat(timeString: string): string {
  return format(parse(timeString, 'HH:mm:ss', new Date()), 'hh:mma');
}

export function convertTo12HourTimeRangeFormat(timeRangeString: string): string {
  const [startTime, endTime] = timeRangeString.split('-');
  const start = parse(startTime, 'HH:mm:ss', new Date());
  const end = parse(endTime, 'HH:mm:ss', new Date());
  return `${format(start, 'hh:mma')} - ${format(end, 'hh:mma')}`;
}

/** @deprecated Use getFormattedDate() instead — this returns a UTC date, not local. */
export function getISODateString(date: Date | string): string {
  return new Date(date).toISOString().substring(0, 10);
}

export function getFormattedDate(date: Date | string): string {
  return format(new Date(date), 'yyyy-MM-dd');
}

export function isSameDate(date1: Date | string, date2: Date | string): boolean {
  const a = new Date(date1);
  const b = new Date(date2);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
