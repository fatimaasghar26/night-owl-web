// shared.js — small pieces reused by several models.
import mongoose from 'mongoose'

const { Schema } = mongoose

// ---------- IDs ----------
// We keep readable string IDs (like the mobile app's Firebase IDs: "u01", "s950", "t05")
// instead of MongoDB's default ObjectId, so existing data and links keep working.
// New documents get a random unique string automatically.
export const stringId = {
  type: String,
  default: () => new mongoose.Types.ObjectId().toString(),
}

// ---------- A place on the map: { lat, lng, address } ----------
export const placeSchema = new Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    address: { type: String, trim: true },
  },
  { _id: false }, // a sub-object, not its own document
)

// A live position has no address
export const pointSchema = new Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
  },
  { _id: false },
)

// ---------- JSON output ----------
// When a document is sent to the website (res.json), rename MongoDB's "_id" to the
// field name the website already uses ("uid" for users, "id" for everything else),
// and drop internal fields like "__v" and secrets like "passwordHash".
export function jsonOptions(idField = 'id') {
  return {
    virtuals: false,
    flattenMaps: true, // walk_sessions.members is a Map → plain object
    transform(doc, ret) {
      ret[idField] = ret._id
      delete ret._id
      delete ret.__v
      delete ret.passwordHash
      return ret
    },
  }
}
