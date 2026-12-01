// Report.js — collection "reports": a user reporting another user to the admins.
import mongoose from 'mongoose'
import { stringId, jsonOptions } from './shared.js'

const reportSchema = new mongoose.Schema(
  {
    _id: stringId,
    reporterUid: { type: String, ref: 'User', required: true },
    reportedUid: { type: String, ref: 'User', required: true },
    reason: { type: String, required: true, trim: true, minlength: 5, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open' },
  },
  { toJSON: jsonOptions() },
)

reportSchema.index({ status: 1, createdAt: -1 })

export default mongoose.model('Report', reportSchema, 'reports')
