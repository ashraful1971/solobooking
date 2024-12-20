import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function getBaseURL() {
  let url = window.location.href
  url = url.split('wp-admin')[0]
  return url
}

export function formattedDate(dateString) {
  let date = new Date(dateString)
  return date.toLocaleDateString()
}

export function capitalizeFirstLetter(string) {
  if (string.length === 0) {
    return string;
  }
  return string[0].toUpperCase() + string.slice(1);
}

export function timeStringToDateTime(timeString) {
  const dateTime = new Date()
  let [hours, minutes] = timeString.split(':')
  const isPM = timeString.endsWith('pm')
  if (!isPM && hours == 12) {
    hours = 0
  }
  dateTime.setHours(parseInt(hours) + (isPM && hours != 12 ? 12 : 0))
  dateTime.setMinutes(parseInt(minutes))
  dateTime.setSeconds(0)

  return dateTime
}

export function getFormattedTimeString(dateTime, type = 'local') {
  let hours = type === 'local' ? dateTime.getHours() : dateTime.getUTCHours()
  const isPM = hours >= 12

  if (hours === 0) {
    hours = 12
  }
  if (hours > 12) {
    hours = hours - 12
  }

  hours = hours.toString().padStart(2, 0)

  let minutes = type === 'local' ? dateTime.getMinutes() : dateTime.getUTCMinutes()
  minutes = minutes.toString().padStart(2, 0)

  return `${hours}:${minutes}${isPM ? 'pm' : 'am'}`
}

export function generateTimeSlots(start, end, interval, buffer = 0) {
  const timeSlots = []

  const startTime = timeStringToDateTime(start)

  const endTime = timeStringToDateTime(end)

  while (startTime <= endTime) {
    const slot = getFormattedTimeString(startTime);
    startTime.setMinutes(startTime.getMinutes() + parseInt(interval))
    if(startTime <= endTime){
      timeSlots.push(slot)
    }
    startTime.setMinutes(startTime.getMinutes() + parseInt(buffer))
  }

  return timeSlots
}

export function compareTimeString(first, second) {
  const firstTime = timeStringToDateTime(first)
  const secondTime = timeStringToDateTime(second)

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
  const [hours, minutes, seconds] = timeString.split(':').map(Number);
  const period = hours >= 12 ? 'pm' : 'am';
  const formattedHours = hours % 12 || 12;
  const formattedTime = `${formattedHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}${period}`;
  return formattedTime;
}

export function getISODateString(date) {
  return new Date(date).toISOString().substring(0, 10)
}

export function getFormattedDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Add 1 to get month in range 1-12
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSameDate(date1, date2) {
  const firstDate = new Date(date1)
  const secondDate = new Date(date2)

  return firstDate.getFullYear() === secondDate.getFullYear() && firstDate.getMonth() === secondDate.getMonth() && firstDate.getDate() === secondDate.getDate()
}

// export function localToUTCTimeString(localTime) {
//   let [hours, minutes] = localTime.split(':')
//   minutes = parseInt(minutes)
//   hours = parseInt(hours)

//   if (localTime.endsWith('pm')) {
//     hours = hours + 12
//   }

//   if (localTime.endsWith('am') && hours === 12) {
//     hours = 0
//   }

//   const date = new Date()

//   date.setHours(hours, minutes, 0)

//   return getFormattedTimeString(date, 'utc')
// }

// export function utcToLocalTimeString(utcTime) {
//   let [hours, minutes] = utcTime.split(':')
//   minutes = parseInt(minutes)
//   hours = parseInt(hours)

//   if (utcTime.endsWith('pm')) {
//     hours = hours + 12
//   }

//   if (localTime.endsWith('am') && hours === 12) {
//     hours = 0
//   }

//   const date = new Date()

//   date.setUTCHours(hours, minutes, 0)

//   return getFormattedTimeString(date)
// }
