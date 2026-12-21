// feedback.routes.js — POST /api/feedback  (the public Contact form; no login needed)
import { Router } from 'express'
import { Feedback } from '../models/index.js'
import { rateLimit } from '../middleware/rateLimit.js'

const router = Router()

// Max 5 messages per IP per hour, to stop spam
router.post('/', rateLimit({ name: 'feedback', max: 5, windowMinutes: 60, message: 'Too many messages. Please try again later.' }), async (req, res) => {
  const { name, email, subject, message, rating } = req.body
  // The Feedback schema checks every field (lengths, email format, rating 1–5)
  const entry = await Feedback.create({ name, email, subject, message, rating: Number(rating) })
  res.status(201).json({ feedback: entry })
})

export default router
