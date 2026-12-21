// matcher.js — who can walk with whom. The same rules and score as the mobile app
// (night_owl/lib/utils/matcher.dart + constants.dart):
//   • same gender only
//   • starting points within 1 km
//   • destinations within 1.5 km
//   • leaving within 30 minutes of each other
// Score 0–100 (higher = better): 100 − (start metres / 20 + destination metres / 30 + minutes apart)
import { distanceKm } from '../../../src/utils/geo.js'

export const START_RADIUS_M = 1000
export const DESTINATION_RADIUS_M = 1500
export const TIME_WINDOW_MIN = 30

// One candidate request → { request, startDistance, destinationDistance, minutesApart, score }, or null
export function compare(mine, other) {
  if (other.uid === mine.uid || other.status !== 'open') return null
  if (!mine.gender || other.gender !== mine.gender) return null
  const minutesApart = Math.round(Math.abs(new Date(other.departAt) - new Date(mine.departAt)) / 60000)
  if (minutesApart > TIME_WINDOW_MIN) return null
  const startDistance = distanceKm(mine.start, other.start) * 1000
  if (startDistance > START_RADIUS_M) return null
  const destinationDistance = distanceKm(mine.destination, other.destination) * 1000
  if (destinationDistance > DESTINATION_RADIUS_M) return null

  const penalty = startDistance / 20 + destinationDistance / 30 + minutesApart
  const score = Math.round(Math.min(100, Math.max(0, 100 - penalty)))
  return { request: other, startDistance, destinationDistance, minutesApart, score }
}

// Best matches first
export function rankMatches(mine, others) {
  return others
    .map((other) => compare(mine, other))
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
}
