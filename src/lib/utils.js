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

export function timeStringToDateTime(timeString){
  const dateTime = new Date()
  let [hours, minutes] = timeString.split(':')
  const isPM = timeString.endsWith('pm')
  if(!isPM && hours == 12){
    hours = 0
  }
  dateTime.setHours(parseInt(hours) + (isPM && hours != 12 ? 12 : 0))
  dateTime.setMinutes(parseInt(minutes))
  dateTime.setSeconds(0)

  return dateTime
}

export function generateTimeSlots(start, end, interval){
  const timeSlots = []
  
  const startTime = timeStringToDateTime(start)

  const endTime = timeStringToDateTime(end)

  while(startTime <= endTime){
    let hours = startTime.getHours()
    const isPM = hours >= 12

    if(hours === 0) {
      hours = 12
    }
    if(hours > 12){
      hours = hours-12
    }
    
    hours = hours.toString().padStart(2, 0)

    const minutes = startTime.getMinutes().toString().padStart(2, 0)

    timeSlots.push(`${hours}:${minutes}${isPM ? 'pm' : 'am'}`);
    
    startTime.setMinutes(startTime.getMinutes()+interval)
  }

  return timeSlots
}

export function compareTimeString(first, second){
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
