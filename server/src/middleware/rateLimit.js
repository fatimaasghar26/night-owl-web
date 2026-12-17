// rateLimit.js — stops password / code guessing and spam: each IP address may only use
// a route a limited number of times per time window.
//
//   router.post('/login', rateLimit({ name: 'login', max: 10, windowMinutes: 15 }), login)
//
// The counters live in MongoDB (collection "rate_limits"), NOT in the server's memory:
// on Vercel each request may run on a different, freshly started copy of the server,
// so an in-memory counter would reset all the time and never stop anyone.
// If the database isn't connected (e.g. while it starts), a small in-memory counter
// is used for that moment instead, so the route is never left unprotected.
import mongoose from 'mongoose'
import { RateLimit } from '../models/index.js'
import { HttpError } from '../utils/httpError.js'

const memory = new Map() // fallback only: "key" → { count, resetAt }

function countInMemory(key, windowMs) {
  const now = Date.now()
  let entry = memory.get(key)
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + windowMs }
    memory.set(key, entry)
  }
  entry.count++
  return { count: entry.count, resetAt: new Date(entry.resetAt) }
}

async function countInDatabase(key, windowMs) {
  const now = new Date()
  // Still inside the current window → add one (atomic, so parallel requests all count)
  let entry = await RateLimit.findOneAndUpdate(
    { _id: key, resetAt: { $gt: now } },
    { $inc: { count: 1 } },
    { new: true },
  )
  if (!entry) {
    // No window yet, or it ended → start a new one
    entry = await RateLimit.findOneAndUpdate(
      { _id: key },
      { $set: { count: 1, resetAt: new Date(now.getTime() + windowMs) } },
      { upsert: true, new: true },
    )
  }
  return entry
}

export function rateLimit({ name, max, windowMinutes, message }) {
  if (!name) throw new Error('rateLimit needs a unique name')
  const windowMs = windowMinutes * 60000

  return async (req, res, next) => {
    const key = `${name}:${req.ip}`
    const useDatabase = mongoose.connection.readyState === 1
    const { count, resetAt } = useDatabase ? await countInDatabase(key, windowMs) : countInMemory(key, windowMs)

    if (count > max) {
      const minutes = Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 60000))
      res.set('Retry-After', String(minutes * 60))
      throw new HttpError(429, message || `Too many attempts. Please wait ${minutes} minute(s) and try again.`)
    }
    next()
  }
}
