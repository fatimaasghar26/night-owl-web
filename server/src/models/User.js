// User.js — collection "users". Same fields as the mobile app's Firebase "users",
// plus passwordHash (website login) and settings (notification preferences).
import mongoose from 'mongoose'
import { stringId, jsonOptions } from './shared.js'

const { Schema } = mongoose

const userSchema = new Schema(
  {
    _id: stringId, // shown to the website as "uid"
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 3, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // no two accounts with the same email
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email'],
    },
    phone: {
      type: String,
      default: '',
      match: [/^(03\d{2}-\d{7})?$/, 'Phone must look like 03XX-XXXXXXX'],
    },
    organization: { type: String, default: '', trim: true },
    verified: { type: Boolean, default: false },
    verifiedVia: { type: String, enum: ['email', 'phone'], default: 'email' },
    gender: { type: String, enum: ['female', 'male'], required: true },
    cnicLast4: {
      type: String,
      required: true,
      // PRIVACY: only the last 4 CNIC digits are ever stored
      match: [/^\d{4}$/, 'cnicLast4 must be exactly 4 digits'],
      validate: {
        // CNIC rule: last digit even = female, odd = male
        validator(value) {
          const expected = Number(value.at(-1)) % 2 === 0 ? 'female' : 'male'
          return expected === this.gender
        },
        message: 'The last CNIC digit does not match the gender (even = female, odd = male)',
      },
    },
    walksCompleted: { type: Number, default: 0, min: 0 },
    role: { type: String, enum: ['user', 'guardian', 'admin'], default: 'user' },
    blocked: { type: Boolean, default: false },
    settings: {
      sosEmail: { type: Boolean, default: true },
      sosSms: { type: Boolean, default: true },
      overdueAlerts: { type: Boolean, default: true },
      weeklySummary: { type: Boolean, default: false },
    },
    // bcrypt hash — never the real password. select:false = not loaded unless asked for.
    passwordHash: { type: String, select: false },
    // When the password last changed: login tokens issued BEFORE this stop working,
    // so changing your password logs out every other device.
    passwordChangedAt: { type: Date, select: false },
    createdAt: { type: Date, default: Date.now },
  },
  { toJSON: jsonOptions('uid') },
)

// Speeds up the admin "filter by role / gender" and phone-login lookups
userSchema.index({ role: 1 })
userSchema.index({ phone: 1 })

export default mongoose.model('User', userSchema, 'users')
