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
