// db.js — connects to MongoDB Atlas with Mongoose.
// The connection string comes from the MONGODB_URI environment variable (server/.env),
// so the database password is never written in the code or pushed to GitHub.
import dns from 'node:dns'
import mongoose from 'mongoose'

// Atlas "mongodb+srv://" addresses need a DNS "SRV" lookup. On some Windows PCs, Node is
// given a local DNS server (127.0.0.1, e.g. from a VPN or security app) that refuses SRV
// lookups (error: querySrv ECONNREFUSED). If that happens, we switch Node to public DNS.
async function ensureSrvLookupWorks(uri) {
  const match = uri.match(/^mongodb\+srv:\/\/(?:[^@/]+@)?([^/?]+)/)
  if (!match) return // a normal mongodb:// address needs no SRV lookup
  try {
    await dns.promises.resolveSrv(`_mongodb._tcp.${match[1]}`)
  } catch (err) {
    if (!['ECONNREFUSED', 'ETIMEOUT', 'ESERVFAIL'].includes(err.code)) return
    console.warn(`⚠  Local DNS refused the Atlas lookup (${err.code}); using public DNS (Google, Cloudflare) instead.`)
    dns.setServers(['8.8.8.8', '1.1.1.1'])
  }
}

// Readable names for mongoose.connection.readyState (0–3)
const STATES = ['disconnected', 'connected', 'connecting', 'disconnecting']

export function databaseStatus() {
  if (!process.env.MONGODB_URI) return 'not configured'
  return STATES[mongoose.connection.readyState] || 'unknown'
}

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    console.warn('⚠  MONGODB_URI is not set. Copy server/.env.example to server/.env and add your Atlas connection string.')
    return false
  }

  // Helpful log messages when the connection drops or comes back
  mongoose.connection.on('disconnected', () => console.warn('⚠  MongoDB disconnected'))
  mongoose.connection.on('reconnected', () => console.log('✔  MongoDB reconnected'))

  try {
    await ensureSrvLookupWorks(uri)
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000, // give up after 10 s instead of waiting forever
    })
    // Show which database we're using, never the password
    console.log(`✔  Connected to MongoDB database "${mongoose.connection.name}"`)
    return true
  } catch (err) {
    console.error('✖  Could not connect to MongoDB:', err.message)
    console.error('   Check: the password in MONGODB_URI, and that your IP is allowed in Atlas → Network Access.')
    return false
  }
}
