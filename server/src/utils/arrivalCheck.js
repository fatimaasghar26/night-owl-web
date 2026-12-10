// arrivalCheck.js — the automatic "arrival check" from the Night Owl design:
// if a walker is still "walking" after their expected arrival time, their walk
// becomes "overdue" and an alert is created for their trusted circle.
//
// Instead of a background timer (free hosting has none), we run this check every
// time someone looks at walk data — a guardian opening the dashboard, a walker
// opening their walk, an admin opening the stats. Same result, much simpler.
import { LiveTrack, Alert } from '../models/index.js'

export async function markOverdueWalks() {
  const lateWalks = await LiveTrack.find({ status: 'walking', expectedArrivalAt: { $lt: new Date() } })
  for (const track of lateWalks) {
    track.status = 'overdue'
    track.updatedAt = new Date()
    await track.save()
    await Alert.create({
      type: 'overdue',
      uid: track.ownerUid,
      name: track.ownerName,
      sessionId: track.sessionId,
      trackId: track._id,
      location: track.location,
    })
  }
}
