// Alert.js — collection "alerts": an SOS press or a missed arrival check.
import mongoose from 'mongoose'
import { stringId, pointSchema, jsonOptions } from './shared.js'

const alertSchema = new mongoose.Schema(
  {
    _id: stringId,
    type: { type: String, enum: ['sos', 'overdue'], required: true },
    uid: { type: String, ref: 'User', required: true },
    name: { type: String, required: true },
    sessionId: { type: String, ref: 'WalkSession', default: null },
    trackId: { type: String, ref: 'LiveTrack', default: null },
    location: { type: pointSchema, required: true },
    createdAt: { type: Date, default: Date.now },
    seen: { type: Boolean, default: false },
    emailed: { type: Number, default: 0 }, // SOS: how many contacts were emailed
  },
  { toJSON: jsonOptions() },
)

alertSchema.index({ uid: 1, createdAt: -1 }) // a guardian's alerts, newest first
alertSchema.index({ seen: 1 }) // unseen counters
// One "overdue" alert per walk at most, even if two requests run the arrival check together
alertSchema.index(
  { trackId: 1, type: 1 },
  { unique: true, partialFilterExpression: { type: 'overdue', trackId: { $type: 'string' } } },
)

export default mongoose.model('Alert', alertSchema, 'alerts')
