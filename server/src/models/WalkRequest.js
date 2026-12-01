// WalkRequest.js — collection "walk_requests": "I want to walk from A to B at this time".
import mongoose from 'mongoose'
import { stringId, placeSchema, jsonOptions } from './shared.js'

const walkRequestSchema = new mongoose.Schema(
  {
    _id: stringId,
    uid: { type: String, ref: 'User', required: true },
    userName: { type: String, required: true },
    gender: { type: String, enum: ['female', 'male'], required: true }, // copied for fast same-gender matching
    start: { type: placeSchema, required: true },
    destination: { type: placeSchema, required: true },
    departAt: { type: Date, required: true },
    status: { type: String, enum: ['open', 'matched', 'active', 'completed', 'cancelled'], default: 'open' },
    sessionId: { type: String, ref: 'WalkSession', default: null },
  },
  { toJSON: jsonOptions() },
)

// Matching looks for OPEN requests of the SAME gender around the same time
walkRequestSchema.index({ status: 1, gender: 1, departAt: 1 })

export default mongoose.model('WalkRequest', walkRequestSchema, 'walk_requests')
