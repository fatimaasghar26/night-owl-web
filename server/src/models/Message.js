// Message.js — collection "messages": chat between the two walkers of a walk session.
// (In the mobile app these live in walk_sessions/{id}/messages.)
import mongoose from 'mongoose'
import { stringId, jsonOptions } from './shared.js'

const messageSchema = new mongoose.Schema(
  {
    _id: stringId,
    sessionId: { type: String, ref: 'WalkSession', required: true },
    senderId: { type: String, ref: 'User', required: true },
    senderName: { type: String, required: true },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
    createdAt: { type: Date, default: Date.now },
  },
  { toJSON: jsonOptions() },
)

messageSchema.index({ sessionId: 1, createdAt: 1 }) // one chat, oldest first

export default mongoose.model('Message', messageSchema, 'messages')
