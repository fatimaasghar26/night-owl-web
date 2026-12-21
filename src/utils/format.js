// format.js — turn dates and names into friendly text.
// All dates in our data are ISO strings, e.g. "2026-11-29T15:26:55.745Z".

const LOCALE = 'en-PK'

// "7:45 pm"
export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' })
}

// "29 Nov 2026"
export function formatDate(iso) {
  return new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
}

// "29 Nov 2026, 7:45 pm"
export function formatDateTime(iso) {
  return `${formatDate(iso)}, ${formatTime(iso)}`
}

// "just now", "5 min ago", "3 h ago", "2 days ago"
export function timeAgo(iso) {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 45) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  return `${days} day${days > 1 ? 's' : ''} ago`
}

// Minutes from now until a time (negative = already passed)
export function minutesUntil(iso) {
  return Math.round((new Date(iso).getTime() - Date.now()) / 60000)
}

// "in 12 min" / "now" / "8 min late"
export function arrivalText(iso) {
  const m = minutesUntil(iso)
  if (m === 0) return 'now'
  const late = m < 0
  const mins = Math.abs(m)
  // 75 → "1 h 15 min", 3000 → "2 days"
  const text = mins < 60 ? `${mins} min` : mins < 1440 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${Math.floor(mins / 1440)} days`
  return late ? `${text} late` : `in ${text}`
}

// Minutes between two ISO times
export function durationMinutes(startIso, endIso) {
  return Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000)
}

// "Ayesha Khan" → "AK"
export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

// Link that opens a point on OpenStreetMap
export function osmLink({ lat, lng }) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`
}
