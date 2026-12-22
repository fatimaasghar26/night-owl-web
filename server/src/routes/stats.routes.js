// stats.routes.js — GET /api/stats (public, no login)
// Real totals for the numbers strip on the home page. Only counts are returned, never people.
// The answer is kept for 5 minutes so the home page can't hammer the database.
import { Router } from 'express'
import { User, WalkSession } from '../models/index.js'

const router = Router()
const KEEP_MS = 5 * 60000
let cached = null // { at, data }

router.get('/', async (req, res) => {
  if (!cached || Date.now() - cached.at > KEEP_MS) {
    const [walksCompleted, members, organizations] = await Promise.all([
      WalkSession.countDocuments({ status: 'completed' }),
      User.countDocuments({ role: 'user', verified: true, blocked: false }),
      User.distinct('organization', { role: 'user', verified: true, blocked: false, organization: { $ne: '' } }),
    ])
    cached = { at: Date.now(), data: { walksCompleted, members, organizations: organizations.length } }
  }
  res.json(cached.data)
})

export default router
