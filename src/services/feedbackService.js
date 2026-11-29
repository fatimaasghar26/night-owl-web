// feedbackService.js — saves Contact / Feedback form submissions.
// Functions return Promises (async) so later we can swap localStorage for
// Firebase (which is async) without changing the Contact page.
import { loadData, saveData, makeId } from './storage'

const KEY = 'feedback'

// Get all feedback, newest first
export async function getFeedback() {
  return loadData(KEY, [])
}

// Save one submission and return the saved record
export async function submitFeedback({ name, email, subject, message, rating }) {
  // Small delay to imitate a real network request (shows the loading spinner)
  await new Promise((resolve) => setTimeout(resolve, 600))

  const entry = {
    id: makeId('fb'),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    subject: subject.trim(),
    message: message.trim(),
    rating: Number(rating),
    createdAt: new Date().toISOString(),
  }

  const all = loadData(KEY, [])
  saveData(KEY, [entry, ...all])
  return entry
}
