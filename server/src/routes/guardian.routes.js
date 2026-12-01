// guardian.routes.js — /api/guardian/... (guardians only)
//
//   GET   /overview             my walkers, their live tracks, alerts and walk history
//   GET   /tracks/:id           one live track + where the walk started
//   POST  /tracks/:id/safe      mark an SOS / overdue walker as safe
//   POST  /alerts/:id/seen      mark one alert as seen
//   POST  /alerts/seen-all      mark all my alerts as seen
import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import * as guardian from '../controllers/guardian.controller.js'

const router = Router()

// Every route in this file: must be logged in AND be a guardian
router.use(requireAuth, requireRole('guardian'))

router.get('/overview', guardian.getOverview)
router.get('/tracks/:id', guardian.getTrack)
router.post('/tracks/:id/safe', guardian.markTrackSafe)
router.post('/alerts/seen-all', guardian.markAllAlertsSeen) // before /:id so "seen-all" isn't read as an id
router.post('/alerts/:id/seen', guardian.markAlertSeen)

export default router
