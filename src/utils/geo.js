// geo.js — small map maths. Points are { lat, lng } objects.

const EARTH_RADIUS_KM = 6371
const toRad = (deg) => (deg * Math.PI) / 180

// Straight-line distance between two points in km (the "haversine" formula).
// The app uses this same idea for its 1 km / 1.5 km matching rules.
export function distanceKm(a, b) {
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

// 0.42 → "420 m", 1.234 → "1.2 km"
export function formatDistance(km) {
  return km < 1 ? `${Math.round(km * 100) * 10} m` : `${km.toFixed(1)} km`
}

// Move `meters` from `from` towards `to` (used to simulate walking).
// Adds a tiny wobble so the path doesn't look like a perfect ruler line.
export function moveTowards(from, to, meters) {
  const total = distanceKm(from, to) * 1000
  if (total <= meters) return { lat: to.lat, lng: to.lng }
  const fraction = meters / total
  const wobble = () => (Math.random() - 0.5) * 0.00012
  return {
    lat: +(from.lat + (to.lat - from.lat) * fraction + wobble()).toFixed(6),
    lng: +(from.lng + (to.lng - from.lng) * fraction + wobble()).toFixed(6),
  }
}

// Leaflet wants [lat, lng] arrays
export const toLatLng = (p) => [p.lat, p.lng]
