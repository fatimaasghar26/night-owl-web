// EmailToken.js — collection "email_tokens": one-time "verify your email" links.
// Only a SHA-256 hash of the token is stored (the real token is only in the email),
// and MongoDB deletes each token automatically when it expires (TTL index).
import mongoose from 'mongoose'

const emailTokenSchema = new mongoose.Schema({
  _id: { type: String }, // sha256(token) as hex
  uid: { type: String, ref: 'User', required: true },
  expiresAt: { type: Date, required: true },
})

emailTokenSchema.index({ uid: 1 })
emailTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export default mongoose.model('EmailToken', emailTokenSchema, 'email_tokens')
