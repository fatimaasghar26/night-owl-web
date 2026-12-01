// seedDatabase.js — replaces all Night Owl data with fresh demo data.
// Used by "npm run seed" (seed.js) AND by the "Reset demo data" button (demo routes).
//
// The data comes from the website's own src/data/mockData.js, so the website and the
// database always use exactly the same demo users, walks, alerts and reports.
import bcrypt from 'bcryptjs'
import { User, Contact, WalkRequest, WalkSession, LiveTrack, Alert, Report, Feedback, OtpCode } from '../models/index.js'
import { buildMockData, DEMO_ACCOUNTS } from '../../../src/data/mockData.js'

// The mock data uses "uid" / "id"; MongoDB stores the ID in "_id"
const withId = (key) => (item) => {
  const { [key]: value, ...rest } = item
  return { _id: value, ...rest }
}

// Returns [{ collection, count }] so callers can report what happened
export async function seedDatabase() {
  const data = buildMockData()

  // Website logins: hash each demo password with bcrypt (10 "salt rounds")
  const hashes = {}
  for (const account of DEMO_ACCOUNTS) {
    hashes[account.uid] = await bcrypt.hash(account.password, 10)
  }
  const users = data.users.map(withId('uid')).map((u) => (hashes[u._id] ? { ...u, passwordHash: hashes[u._id] } : u))

  const plan = [
    [User, users],
    [Contact, data.contacts.map(withId('id'))],
    [WalkSession, data.walk_sessions.map(withId('id'))],
    [WalkRequest, data.walk_requests.map(withId('id'))],
    [LiveTrack, data.live_tracks.map(withId('id'))],
    [Alert, data.alerts.map(withId('id'))],
    [Report, data.reports.map(withId('id'))],
    [Feedback, []],
    [OtpCode, []],
  ]

  const result = []
  for (const [Model, docs] of plan) {
    await Model.deleteMany({})
    // insertMany runs every schema validation rule, so bad demo data fails loudly here
    if (docs.length) await Model.insertMany(docs)
    await Model.syncIndexes() // create the indexes defined in the schema
    result.push({ collection: Model.collection.collectionName, count: docs.length })
  }
  return result
}
