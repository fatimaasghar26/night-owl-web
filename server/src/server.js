// server.js — the entry point: connect to MongoDB, then start listening.
//   npm run dev    → restarts automatically when you save a file (node --watch)
//   npm start      → for the hosting service
import app from './app.js'
import { connectDatabase } from './config/db.js'

const PORT = process.env.PORT || 5050

// Logins can't work without a signing key — say so clearly at startup
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.warn('⚠  JWT_SECRET is missing or too short in server/.env — login routes will fail. See .env.example.')
}

// Start the web server first, so /api/health can report the database status
// even while MongoDB is still connecting (or not set up yet).
app.listen(PORT, () => {
  console.log(`🦉 Night Owl API running on http://localhost:${PORT}`)
  console.log(`   Health check: http://localhost:${PORT}/api/health`)
})

connectDatabase()
