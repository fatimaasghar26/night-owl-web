// Feedback.js — collection "feedback": messages from the website's Contact form.
import mongoose from 'mongoose'
import { stringId, jsonOptions } from './shared.js'

const feedbackSchema = new mongoose.Schema(
  {
    _id: stringId,
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true, minlength: 20, maxlength: 1000 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    createdAt: { type: Date, default: Date.now },
  },
  { toJSON: jsonOptions() },
)

export default mongoose.model('Feedback', feedbackSchema, 'feedback')
