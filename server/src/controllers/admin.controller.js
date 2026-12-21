// admin.controller.js — everything the admin panel needs (admins only).
import { User, Contact, WalkSession, WalkRequest, LiveTrack, Alert, Report, Feedback } from '../models/index.js'
import { linkGuardianContacts } from '../utils/emailVerification.js'
import bcrypt from 'bcryptjs'
import { HttpError, validationError } from '../utils/httpError.js'
import { validatePassword } from '../../../src/utils/validation.js'
import { markOverdueWalks } from '../utils/arrivalCheck.js'

const DAYS = 14
const TIME_ZONE = 'Asia/Karachi' // count "walks per day" in Pakistan time, not the server's

// "2026-12-01" for a date, in Pakistan time
const dayKey = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(date)
const dayLabel = (date) => date.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', timeZone: TIME_ZONE })

// ===========================================================================
// GET /api/admin/stats — the dashboard numbers, calculated INSIDE MongoDB
// with aggregation pipelines ($match → $group → $sort), instead of sending
// every document to the browser to count there.
// ===========================================================================
export async function getStats(req, res) {
  await markOverdueWalks() // the automatic arrival check
  const since = new Date(Date.now() - DAYS * 86400000)

  const [userTotals, genderGroups, walksByDay, areaGroups, activeSos, openReports] = await Promise.all([
    // Totals for walkers (role "user")
    User.aggregate([
      { $match: { role: 'user' } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          verified: { $sum: { $cond: ['$verified', 1, 0] } },
          blocked: { $sum: { $cond: ['$blocked', 1, 0] } },
        },
      },
    ]),
    // Walkers by gender
    User.aggregate([{ $match: { role: 'user' } }, { $group: { _id: '$gender', count: { $sum: 1 } } }]),
    // Walk sessions per day for the last 14 days
    WalkSession.aggregate([
      { $match: { departAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$departAt', timezone: TIME_ZONE } },
          count: { $sum: 1 },
        },
      },
    ]),
    // Busiest destinations in walk requests (top 6)
    WalkRequest.aggregate([
      { $group: { _id: '$destination.address', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]),
    LiveTrack.countDocuments({ status: 'sos' }),
    Report.countDocuments({ status: 'open' }),
  ])

  // Fill in days with no walks as 0, oldest → newest
  const counts = Object.fromEntries(walksByDay.map((d) => [d._id, d.count]))
  const perDay = Array.from({ length: DAYS }, (_, i) => {
    const date = new Date(Date.now() - (DAYS - 1 - i) * 86400000)
    return { date: dayKey(date), label: dayLabel(date), count: counts[dayKey(date)] || 0 }
  })

  const totals = userTotals[0] || { total: 0, verified: 0, blocked: 0 }
  const gender = { female: 0, male: 0 }
  genderGroups.forEach((g) => (gender[g._id] = g.count))

  res.json({
    kpis: {
      totalUsers: totals.total,
      verified: totals.verified,
      blocked: totals.blocked,
      walksToday: perDay.at(-1).count,
      activeSos,
      openReports,
    },
    perDay,
    gender,
    areas: areaGroups.map((a) => [a._id, a.count]),
  })
}

// ===========================================================================
// Users — full CRUD
// ===========================================================================

// Fields an admin may set. Never passwordHash (users set their own passwords),
// never walksCompleted (counted by the app).
const USER_FIELDS = ['name', 'email', 'phone', 'organization', 'gender', 'cnicLast4', 'role', 'verified', 'verifiedVia', 'blocked']
const pickUserFields = (body) => Object.fromEntries(USER_FIELDS.filter((f) => f in body).map((f) => [f, body[f]]))

// GET /api/admin/users
export async function listUsers(req, res) {
  res.json({ users: await User.find().sort({ createdAt: -1 }) })
}

// POST /api/admin/users — adding someone by hand, with a starting password they can change later
export async function createUser(req, res) {
  const { password = '' } = req.body
  validationError({ password: validatePassword(password) })
  const user = await User.create({
    ...pickUserFields(req.body),
    walksCompleted: 0,
    passwordHash: await bcrypt.hash(password, 10),
  })
  await linkGuardianContacts(user) // a verified guardian added by hand: connect their walkers
  res.status(201).json({ user })
}

// PATCH /api/admin/users/:uid — edit, verify, block / unblock
export async function updateUser(req, res) {
  const user = await User.findById(req.params.uid)
  if (!user) throw new HttpError(404, 'User not found.')
  const changes = pickUserFields(req.body)

  // Admins can't lock themselves out
  if (user._id === req.user._id && (changes.blocked === true || (changes.role && changes.role !== 'admin'))) {
    throw new HttpError(400, "You can't block yourself or remove your own admin role.")
  }
  // Never leave Night Owl without an admin
  if (user.role === 'admin' && changes.role && changes.role !== 'admin' && (await User.countDocuments({ role: 'admin' })) === 1) {
    throw new HttpError(409, 'This is the only admin. Make another user an admin first.')
  }

  const oldEmail = user.email
  user.set(changes)
  await user.save() // runs the schema rules, e.g. CNIC digit must match gender

  // New email → the old trusted-circle links were for the old address: drop them
  if (user.email !== oldEmail) await Contact.updateMany({ linkedUid: user._id }, { linkedUid: null })
  await linkGuardianContacts(user) // e.g. the admin just verified this guardian
  res.json({ user })
}

// DELETE /api/admin/users/:uid
export async function deleteUser(req, res) {
  const user = await User.findById(req.params.uid)
  if (!user) throw new HttpError(404, 'User not found.')
  if (user._id === req.user._id) throw new HttpError(400, "You can't delete your own account here — use My profile.")
  if (user.role === 'admin' && (await User.countDocuments({ role: 'admin' })) === 1) {
    throw new HttpError(409, 'This is the only admin and cannot be deleted.')
  }
  await Contact.updateMany({ linkedUid: user._id }, { linkedUid: null }) // unlink as a guardian
  await user.deleteOne()
  res.status(204).end()
}

// ===========================================================================
// Read-only lists used by the admin pages
// ===========================================================================
export async function listContacts(req, res) {
  res.json({ contacts: await Contact.find() })
}
export async function listLiveTracks(req, res) {
  res.json({ tracks: await LiveTrack.find().sort({ updatedAt: -1 }) })
}
export async function listFeedback(req, res) {
  res.json({ feedback: await Feedback.find().sort({ createdAt: -1 }) })
}

// ===========================================================================
// Reports
// ===========================================================================
export async function listReports(req, res) {
  res.json({ reports: await Report.find().sort({ createdAt: -1 }) })
}

// PATCH /api/admin/reports/:id   { status: 'open' | 'resolved' | 'dismissed' }
export async function updateReport(req, res) {
  const report = await Report.findById(req.params.id)
  if (!report) throw new HttpError(404, 'Report not found.')
  report.status = req.body.status // the schema rejects anything else
  await report.save()
  res.json({ report })
}

// ===========================================================================
// SOS log
// ===========================================================================
export async function listAlerts(req, res) {
  await markOverdueWalks()
  res.json({ alerts: await Alert.find().sort({ createdAt: -1 }) })
}

// PATCH /api/admin/alerts/:id   { seen: true }
export async function updateAlert(req, res) {
  const alert = await Alert.findById(req.params.id)
  if (!alert) throw new HttpError(404, 'Alert not found.')
  if (typeof req.body.seen === 'boolean') alert.seen = req.body.seen
  await alert.save()
  res.json({ alert })
}
