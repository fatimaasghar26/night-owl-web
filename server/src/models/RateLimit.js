// RateLimit.js — collection "rate_limits": how many times one IP used one route
// in the current time window. Kept in MongoDB (not in memory) because on Vercel every
// request can land on a different, freshly started server.
import mongoose from 'mongoose'

const rateLimitSchema = new mongoose.Schema({
  _id: { type: String }, // "<limit name>:<ip>"
  count: { type: Number, default: 0 },
  resetAt: { type: Date, required: true },
})

// MongoDB deletes finished windows by itself
rateLimitSchema.index({ resetAt: 1 }, { expireAfterSeconds: 0 })

export default mongoose.model('RateLimit', rateLimitSchema, 'rate_limits')
