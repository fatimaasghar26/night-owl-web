// WalkSession.js — collection "walk_sessions": two walkers walking together.
// members is keyed by user ID: { "u01": { name, start, destination, ... }, "u05": {...} }
//
// Life of a session (same as the mobile app):
//   proposed  → A sent B a walk request (proposedBy = A)
//   active    → B accepted: both live tracks start
//   completed → both arrived          declined → B said no
//   cancelled → withdrawn by A, or ended during the walk
import mongoose from 'mongoose'
import { stringId, placeSchema, pointSchema, jsonOptions } from './shared.js'

const { Schema } = mongoose

const memberSchema = new Schema(
  {
    name: { type: String, required: true },
    requestId: { type: String, ref: 'WalkRequest', default: null },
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
    // The two user IDs sorted and joined ("u01|u05"). With the unique index below,
    // the same two people can never have two open proposals at once — even if both
    // press "Send request" at the same moment.
    pairKey: { type: String, default: null },
    status: {
      type: String,
      enum: ['proposed', 'matched', 'active', 'completed', 'declined', 'cancelled'],
      default: 'proposed',
    },
    proposedBy: { type: String, ref: 'User', default: null },
    departAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    members: { type: Map, of: memberSchema }, // a Map because the keys are user IDs
  },
  { toJSON: jsonOptions() },
)

walkSessionSchema.index({ participants: 1, departAt: -1 }) // "walk history of these people"
walkSessionSchema.index({ departAt: -1 }) // "walks per day" chart
walkSessionSchema.index({ pairKey: 1 }, { unique: true, partialFilterExpression: { status: 'proposed' } })

export const pairKeyOf = (a, b) => [a, b].sort().join('|')

export default mongoose.model('WalkSession', walkSessionSchema, 'walk_sessions')
