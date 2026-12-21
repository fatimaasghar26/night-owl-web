// Contact.js — collection "contacts": a walker's trusted circle.
// ownerUid = the walker; linkedUid = the guardian's website account (null if none yet).
import mongoose from 'mongoose'
import { stringId, jsonOptions } from './shared.js'

const contactSchema = new mongoose.Schema(
  {
    _id: stringId,
    ownerUid: { type: String, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: '' },
    email: { type: String, default: '', lowercase: true, trim: true },
    relation: { type: String, default: '', trim: true },
    linkedUid: { type: String, ref: 'User', default: null },
  },
  { toJSON: jsonOptions() },
)

// "Who added this guardian?" (guardian overview) and "who is in my circle?"
contactSchema.index({ linkedUid: 1 })
contactSchema.index({ ownerUid: 1 })

export default mongoose.model('Contact', contactSchema, 'contacts')
