// OtpCode.js — collection "otp_codes": one-time phone login codes.
// Only a bcrypt HASH of the code is stored, and MongoDB deletes each code
// automatically when it expires (a "TTL index" on expiresAt).
import mongoose from 'mongoose'

const otpCodeSchema = new mongoose.Schema({
  _id: { type: String }, // the phone number, e.g. "0300-5550101" (one active code per phone)
  codeHash: { type: String, required: true },
  role: { type: String, enum: ['user', 'guardian', 'admin'], required: true },
  attempts: { type: Number, default: 0 }, // wrong guesses so far
  expiresAt: { type: Date, required: true },
})

// expireAfterSeconds: 0 → delete the document as soon as expiresAt has passed
otpCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export default mongoose.model('OtpCode', otpCodeSchema, 'otp_codes')
