// arrivalCheck.js — the automatic "arrival check" from the Night Owl design:
// if a walker is still "walking" after their expected arrival time, their walk
// becomes "overdue" and an alert is created for their trusted circle.
//
// Instead of a background timer (free hosting has none), we run this check every
// time someone looks at walk data — a guardian opening the dashboard, a walker
// opening their walk, an admin opening the stats.
//
// Several requests can run this at the same moment, so each late walk is CLAIMED with
// one atomic update (status walking → overdue). Only the request that wins the claim
// creates the alert, and a unique index on alerts (trackId + "overdue") is a second
// safety net: a walk can never get two overdue alerts.
import { LiveTrack, Alert } from '../models/index.js'

const MIN_GAP_MS = 5000 // don't re-scan more often than this on one server instance
let lastRun = 0

export async function markOverdueWalks() {
  const now = new Date()
  if (now - lastRun < MIN_GAP_MS) return
  lastRun = now.getTime()

  const late = await LiveTrack.find({ status: 'walking', expectedArrivalAt: { $lt: now } }).select('_id')
  for (const { _id } of late) {
    const track = await LiveTrack.findOneAndUpdate(
      { _id, status: 'walking', expectedArrivalAt: { $lt: now } },
      { status: 'overdue', updatedAt: now },
      { new: true },
    )
    if (!track) continue // another request claimed it first

    try {
      await Alert.create({
        type: 'overdue',
        uid: track.ownerUid,
        name: track.ownerName,
        sessionId: track.sessionId,
        trackId: track._id,
        location: track.location,
      })
    } catch (err) {
      if (err.code !== 11000) throw err // 11000 = the alert already exists: nothing to do
    }
  }
}

// For tests and "Reset demo data": run the next check straight away
export function resetArrivalCheckTimer() {
  lastRun = 0
}
