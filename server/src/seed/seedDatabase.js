// seedDatabase.js — replaces all Night Owl data with fresh demo data.
// Used by "npm run seed" (seed.js) AND by the admin's "Reset demo data" button (demo routes).
//
// The walks, alerts and people come from the website's src/data/mockData.js, so the
// website and the database use the same demo data. Logins come from demoAccounts.js
// (server only), so no password is ever part of the website code.
import bcrypt from 'bcryptjs'
import { User, Contact, WalkRequest, WalkSession, LiveTrack, Alert, Report, Feedback, OtpCode } from '../models/index.js'
import { buildMockData } from '../../../src/data/mockData.js'
import { DEMO_LOGINS, DEMO_ADMIN_UID } from './demoAccounts.js'

// The mock data uses "uid" / "id"; MongoDB stores the ID in "_id"
const withId = (key) => (item) => {
  const { [key]: value, ...rest } = item
  return { _id: value, ...rest }
}

// Returns { collections: [{ collection, count }], adminHasPassword }
export async function seedDatabase() {
  const data = buildMockData()

  // Keep the admin's PRIVATE password across resets. Only a password set with
  // "npm run set-admin-password" counts (it records passwordChangedAt); an old
  // seeded password is not kept, because it was public.
  const existingAdmin = await User.findById(DEMO_ADMIN_UID).select('+passwordHash +passwordChangedAt')
  const keepAdmin = existingAdmin?.passwordHash && existingAdmin?.passwordChangedAt
  const adminLogin = keepAdmin
    ? { passwordHash: existingAdmin.passwordHash, passwordChangedAt: existingAdmin.passwordChangedAt }
    : {}

  // Demo walker + guardian logins: hash each password with bcrypt (10 "salt rounds")
  const logins = { [DEMO_ADMIN_UID]: adminLogin }
  for (const account of DEMO_LOGINS) {
    logins[account.uid] = { passwordHash: await bcrypt.hash(account.password, 10) }
  }
  const users = data.users.map(withId('uid')).map((u) => ({ ...u, ...(logins[u._id] || {}) }))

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

  const collections = []
  for (const [Model, docs] of plan) {
    await Model.deleteMany({})
    // insertMany runs every schema validation rule, so bad demo data fails loudly here
    if (docs.length) await Model.insertMany(docs)
    await Model.syncIndexes() // create the indexes defined in the schema
    collections.push({ collection: Model.collection.collectionName, count: docs.length })
  }
  return { collections, adminHasPassword: Boolean(keepAdmin) }
}

// Empties the database for a fresh start: every walk, alert, report, contact and
// message is deleted, and so is every account EXCEPT the admins (so you can still log in).
// Returns [{ collection, count }] = how many documents were deleted from each.
export async function clearDatabase() {
  const plan = [
    [User, { role: { $ne: 'admin' } }],
    [Contact, {}],
    [WalkSession, {}],
    [WalkRequest, {}],
    [LiveTrack, {}],
    [Alert, {}],
    [Report, {}],
    [Feedback, {}],
    [OtpCode, {}],
  ]
  const deleted = []
  for (const [Model, filter] of plan) {
    const { deletedCount } = await Model.deleteMany(filter)
    deleted.push({ collection: Model.collection.collectionName, count: deletedCount })
  }
  return deleted
}
