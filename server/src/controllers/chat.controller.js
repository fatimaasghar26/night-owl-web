// chat.controller.js — chat between the two walkers of a walk (like the mobile app's chat screen).
// Only the two participants can read or write. Messages can be sent while the walk is active;
// after it ends the chat stays readable.
import { WalkSession, Message } from '../models/index.js'
import { HttpError } from '../utils/httpError.js'

const MAX_LENGTH = 500
const PAGE = 200 // newest 200 messages at most per request

// The session, if I am one of its two walkers (same 404 for "doesn't exist" and "not yours")
async function mySession(user, sessionId) {
  const session = await WalkSession.findOne({ _id: sessionId, participants: user._id })
  if (!session || session.status === 'proposed' || session.status === 'declined') {
    throw new HttpError(404, 'Chat not found.')
  }
  return session
}

// GET /api/chat/:sessionId/messages?after=<ISO time>  → { messages } oldest first
// "after" lets the page ask only for new messages when it checks again.
export async function listMessages(req, res) {
  await mySession(req.user, req.params.sessionId)
  const filter = { sessionId: req.params.sessionId }
  const after = req.query.after ? new Date(req.query.after) : null
  if (after && !Number.isNaN(after.getTime())) filter.createdAt = { $gt: after }

  const newestFirst = await Message.find(filter).sort({ createdAt: -1 }).limit(PAGE)
  res.json({ messages: newestFirst.reverse() })
}

// POST /api/chat/:sessionId/messages   { text }
export async function sendMessage(req, res) {
  const session = await mySession(req.user, req.params.sessionId)
  if (session.status !== 'active') throw new HttpError(409, 'This walk has ended, so the chat is closed.')

  const text = typeof req.body.text === 'string' ? req.body.text.trim() : ''
  if (!text) throw new HttpError(400, 'Type a message first.', { text: 'Type a message first.' })
  if (text.length > MAX_LENGTH) {
    throw new HttpError(400, `Messages can be at most ${MAX_LENGTH} characters.`, { text: 'Message is too long.' })
  }

  const message = await Message.create({
    sessionId: session._id,
    senderId: req.user._id,
    senderName: req.user.name,
    text,
  })
  res.status(201).json({ message })
}
