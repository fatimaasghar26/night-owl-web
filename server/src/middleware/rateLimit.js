// rateLimit.js — stops password guessing: each IP address may only try a route
// a limited number of times per time window.
//   router.post('/login', rateLimit({ max: 10, windowMinutes: 15 }), login)
// (Kept in memory: fine for one server. A big site would store this in Redis.)
import { HttpError } from '../utils/httpError.js'

export function rateLimit({ max, windowMinutes, message }) {
  const hits = new Map() // "ip" → { count, resetAt }

  return (req, res, next) => {
    const now = Date.now()
    const key = req.ip
    let entry = hits.get(key)
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMinutes * 60000 }
      hits.set(key, entry)
    }
    entry.count++
    if (entry.count > max) {
      const minutes = Math.ceil((entry.resetAt - now) / 60000)
      res.set('Retry-After', String(minutes * 60))
      throw new HttpError(429, message || `Too many attempts. Please wait ${minutes} minute(s) and try again.`)
    }
    next()
  }
}
