// Showtimes are read in the cinema's time zone, wherever the visitor is.
const CINEMA_TIME_ZONE = 'Asia/Amman'

export function formatTime(iso: string | number): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: CINEMA_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function formatDate(iso: string, weekday: 'long' | 'short' = 'long'): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: CINEMA_TIME_ZONE,
    weekday,
    day: 'numeric',
    month: weekday,
  }).formatToParts(new Date(iso))
  const get = (type: string) => parts.find((part) => part.type === type)?.value
  return `${get('weekday')} ${get('day')} ${get('month')}`
}

export function formatRuntime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(' ')
}

/**
 * Multiplies in whole fils (1 JOD = 1000 fils) because 0.1 + 0.2 !== 0.3 in floats.
 * This is a preview only: the server calculates the amount that is charged.
 */
export function formatTotal(price: string, seatCount: number): string {
  const fils = Math.round(Number(price) * 1000) * seatCount
  return `${Math.floor(fils / 1000)}.${String(fils % 1000).padStart(3, '0')}`
}
