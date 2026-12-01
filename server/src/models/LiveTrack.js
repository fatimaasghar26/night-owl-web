// LiveTrack.js — collection "live_tracks": one walker's live position during a walk.
// The phone updates `location` every few seconds; guardians watch it on the map.
import mongoose from 'mongoose'
import { stringId, placeSchema, pointSchema, jsonOptions } from './shared.js'

const liveTrackSchema = new mongoose.Schema(
  {
    _id: stringId,
    ownerUid: { type: String, ref: 'User', required: true },
    ownerName: { type: String, required: true },
    ownerPhone: { type: String, default: '' },
    partnerName: { type: String, default: '' },
    sessionId: { type: String, ref: 'WalkSession', required: true },
    status: { type: String, enum: ['walking', 'arrived', 'sos', 'overdue', 'safe'], default: 'walking' },
    location: { type: pointSchema, required: true },
    destination: { type: placeSchema, required: true },
    expectedArrivalAt: { type: Date, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { toJSON: jsonOptions() },
)

liveTrackSchema.index({ ownerUid: 1, updatedAt: -1 }) // "latest track of this walker"
liveTrackSchema.index({ status: 1 }) // "active SOS" count

export default mongoose.model('LiveTrack', liveTrackSchema, 'live_tracks')
