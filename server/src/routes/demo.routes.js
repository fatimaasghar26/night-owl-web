// demo.routes.js — /api/demo/... — ONLY works in demo mode (development / presentation).
//
//   POST /reset            put all data back to the demo starting point (admins only)
//   POST /tracks/:id/step  move a walking walker ~60 m towards their destination
//
// In the real system the walker's PHONE sends its GPS position. For the website demo
// the server "walks" for them, using the same rules the app will use:
//   within 50 m of the destination → arrived;  past the expected time → overdue + alert
import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { LiveTrack, Alert, Contact, WalkSession } from '../models/index.js'
import { seedDatabase } from '../seed/seedDatabase.js'
import { isDemoMode } from '../utils/demo.js'
import { HttpError } from '../utils/httpError.js'
import { distanceKm, moveTowards } from '../../../src/utils/geo.js'

const STEP_METERS = 60
const ARRIVED_KM = 0.05

const router = Router()

router.use((req, res, next) => {
  if (!isDemoMode()) throw new HttpError(404, 'Demo features are turned off on this server.')
  next()
})
router.use(requireAuth)

// POST /api/demo/reset — ADMINS ONLY: it replaces every collection
router.post('/reset', requireRole('admin'), async (req, res) => {
  const { collections } = await seedDatabase()
  res.json({ message: 'Demo data has been reset.', collections })
})

// POST /api/demo/tracks/:id/step  (a guardian of that walker, or an admin)
router.post('/tracks/:id/step', async (req, res) => {
  const track = await LiveTrack.findById(req.params.id)
  if (!track) throw new HttpError(404, 'Walk not found.')
  if (req.user.role !== 'admin') {
    const isMyWalker = await Contact.exists({ ownerUid: track.ownerUid, linkedUid: req.user._id })
    if (!isMyWalker) throw new HttpError(404, 'Walk not found.')
  }
  if (track.status !== 'walking') return res.json({ track }) // only walking people move

  const here = { lat: track.location.lat, lng: track.location.lng }
  const goal = { lat: track.destination.lat, lng: track.destination.lng }
  const now = new Date()

  if (distanceKm(here, goal) <= ARRIVED_KM) {
    track.location = goal
    track.status = 'arrived'
    // Also mark this walker as arrived in their walk session
    const session = await WalkSession.findById(track.sessionId)
    const member = session?.members?.get(track.ownerUid)
    if (member) {
      member.arrived = true
      member.location = goal
      await session.save()
    }
  } else {
    track.location = moveTowards(here, goal, STEP_METERS)
    // Arrival check: still walking after the expected time → overdue
    if (now > track.expectedArrivalAt) {
      track.status = 'overdue'
      await Alert.create({
        type: 'overdue',
        uid: track.ownerUid,
        name: track.ownerName,
        sessionId: track.sessionId,
        trackId: track._id,
        location: track.location,
        createdAt: now,
        seen: false,
      })
    }
  }
  track.updatedAt = now
  await track.save()
  res.json({ track })
})

export default router
