import { clsx } from "clsx"
import { format, parse } from "date-fns"
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function getBaseURL() {
  let url = window.location.href
  url = url.split('wp-admin')[0]
  return url
}

export function prettyDate(dateString) {
  let date = new Date(dateString)
  return format(date, 'MMM dd, yyyy')
}

export function capitalizeFirstLetter(string) {
  if (string.length === 0) {
    return string;
  }
  return string[0].toUpperCase() + string.slice(1);
}

export function generateTimeSlots(start, end, interval, buffer = 0) {
  const timeSlots = []

  const startTime = parse(start, 'HH:mm:ss', new Date())
  const endTime = parse(end, 'HH:mm:ss', new Date())

  while (startTime <= endTime) {
    const slot = format(startTime, 'HH:mm:ss');
    startTime.setMinutes(startTime.getMinutes() + parseInt(interval))
    if(startTime <= endTime){
      timeSlots.push(slot)
    }
    startTime.setMinutes(startTime.getMinutes() + parseInt(buffer))
  }

  return timeSlots
}

export function compareTimeString(first, second) {
  const firstTime = parse(first, 'HH:mm:ss', new Date())
  const secondTime = parse(second, 'HH:mm:ss', new Date())

  return {
    greater: () => {
      return firstTime > secondTime
    },
    less: () => {
      return firstTime < secondTime
    },
    equal: () => {
      return firstTime === secondTime
    },
  }
}

export function convertTo12HourFormat(timeString) {
  const date = parse(timeString, 'HH:mm:ss', new Date())
  return format(date, 'hh:mma')
}

export function convertTo12HourTimeRangeFormat(timeRangeString) {
  const [startTime, endTime] = timeRangeString.split('-')
  const start = parse(startTime, 'HH:mm:ss', new Date())
  const end = parse(endTime, 'HH:mm:ss', new Date())
  return `${format(start, 'hh:mma')} - ${format(end, 'hh:mma')}`
}

export function getISODateString(date) {
  return new Date(date).toISOString().substring(0, 10)
}

export function getFormattedDate(date) {
  return format(new Date(date), 'yyyy-MM-dd')
}

export function isSameDate(date1, date2) {
  const firstDate = new Date(date1)
  const secondDate = new Date(date2)

  return firstDate.getFullYear() === secondDate.getFullYear() && firstDate.getMonth() === secondDate.getMonth() && firstDate.getDate() === secondDate.getDate()
}