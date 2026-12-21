// chat.routes.js — /api/chat/... (walkers only)
//
//   GET   /:sessionId/messages?after=ISO   messages of my walk, oldest first
//   POST  /:sessionId/messages             { text } send a message
import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import * as chat from '../controllers/chat.controller.js'

const router = Router()
router.use(requireAuth, requireRole('user'))

router.get('/:sessionId/messages', chat.listMessages)
router.post(
  '/:sessionId/messages',
  rateLimit({ name: 'chat', max: 30, windowMinutes: 1, message: "You're sending messages too fast. Please slow down." }),
  chat.sendMessage,
)

export default router
