// WalkSession.js — collection "walk_sessions": two matched walkers walking together.
// members is keyed by user ID: { "u01": { name, start, destination, ... }, "u05": {...} }
import mongoose from 'mongoose'
import { stringId, placeSchema, pointSchema, jsonOptions } from './shared.js'

const { Schema } = mongoose

const memberSchema = new Schema(
  {
    name: { type: String, required: true },
    start: placeSchema,
    destination: placeSchema,
    location: pointSchema,
    arrived: { type: Boolean, default: false },
    arrivalDeadline: Date,
    trackId: { type: String, ref: 'LiveTrack', default: null },
  },
  { _id: false },
)

const walkSessionSchema = new Schema(
  {
    _id: stringId,
    participants: {
      type: [{ type: String, ref: 'User' }],
      validate: { validator: (list) => list.length === 2, message: 'A walk session has exactly 2 participants' },
    },
    status: {
      type: String,
      enum: ['proposed', 'matched', 'active', 'completed', 'declined', 'cancelled'],
      default: 'proposed',
    },
    departAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
    members: { type: Map, of: memberSchema }, // a Map because the keys are user IDs
  },
  { toJSON: jsonOptions() },
)

walkSessionSchema.index({ participants: 1, departAt: -1 }) // "walk history of these people"
walkSessionSchema.index({ departAt: -1 }) // "walks per day" chart

export default mongoose.model('WalkSession', walkSessionSchema, 'walk_sessions')
