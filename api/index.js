// api/index.js — runs the Night Owl Express API on Vercel (free, no card needed).
//
// Vercel turns every file in the /api folder into a "serverless function": a small
// server that starts when a request arrives. vercel.json sends every /api/... request
// here, and we hand it to the SAME Express app we run locally with `npm run server`.
// Locally nothing changes — this file is only used on Vercel.
import app from '../server/src/app.js'
import { connectDatabase } from '../server/src/config/db.js'

// Connect to MongoDB once per function instance and reuse the connection for
// later requests (a warm instance keeps it open between requests).
let connecting = null

export default async function handler(req, res) {
  if (!connecting) connecting = connectDatabase()
  const connected = await connecting
  if (!connected) connecting = null // failed → try again on the next request
  return app(req, res)
}
