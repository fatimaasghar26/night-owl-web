// guardian.controller.js — what a guardian (family / trusted contact) can see and do.
//
// THE PRIVACY RULE: a guardian sees ONLY walkers who added them to their trusted
// circle (contacts.linkedUid = this guardian). Every route below checks it on the
// server — hiding a button on the website is not enough.
import { User, Contact, LiveTrack, Alert, WalkSession } from '../models/index.js'
import { HttpError } from '../utils/httpError.js'
import { markOverdueWalks } from '../utils/arrivalCheck.js'

// IDs of the walkers who trust this guardian
async function myWalkerIds(guardianId) {
  return Contact.distinct('ownerUid', { linkedUid: guardianId })
}

// A track as a guardian sees it: plus the walker's phone, so the guardian can call them.
// (The phone is not stored on the track, because the walking partner can read tracks.)
export async function trackForGuardian(track) {
  const owner = await User.findById(track.ownerUid).select('phone')
  return { ...track.toJSON(), ownerPhone: owner?.phone || '' }
}

// A walk session as a guardian may see it. The session also holds the PARTNER's start,
// destination and live location — but the partner never added this guardian, so the
// guardian only gets the partner's name.
function sessionForGuardian(session, walkerIds) {
  const { members = {}, ...rest } = session.toJSON()
  const visible = Object.fromEntries(
    Object.entries(members).map(([uid, member]) => [uid, walkerIds.includes(uid) ? member : { name: member.name }]),
  )
  return { ...rest, members: visible }
}

// Load a live track, but only if it belongs to one of my walkers
async function findMyTrack(guardianId, trackId) {
  const track = await LiveTrack.findById(trackId)
  const walkerIds = await myWalkerIds(guardianId)
  // Same 404 for "doesn't exist" and "not yours", so IDs can't be probed
  if (!track || !walkerIds.includes(track.ownerUid)) {
    throw new HttpError(404, "This walk doesn't exist, or the walker hasn't added you to their trusted circle.")
  }
  return track
}

// GET /api/guardian/overview → { people, alerts, sessions }
// Everything the guardian dashboard needs, in one request.
export async function getOverview(req, res) {
  await markOverdueWalks() // the automatic arrival check
  const contacts = await Contact.find({ linkedUid: req.user._id })
  const walkerIds = [...new Set(contacts.map((c) => c.ownerUid))]

  // Four queries at the same time (in parallel)
  const [walkers, tracks, alerts, sessions] = await Promise.all([
    User.find({ _id: { $in: walkerIds } }).select('name phone gender'),
    LiveTrack.find({ ownerUid: { $in: walkerIds } }).sort({ updatedAt: -1 }),
    Alert.find({ uid: { $in: walkerIds } }).sort({ createdAt: -1 }),
    WalkSession.find({ participants: { $in: walkerIds }, status: { $ne: 'proposed' } }).sort({ departAt: -1 }),
  ])

  const people = contacts.map((contact) => {
    const walker = walkers.find((w) => w._id === contact.ownerUid)
    return {
      uid: contact.ownerUid,
      name: walker?.name || 'Unknown user',
      phone: walker?.phone || '',
      gender: walker?.gender,
      relation: contact.relation, // what the walker calls this guardian, e.g. "Mother"
      track: tracks.find((t) => t.ownerUid === contact.ownerUid) || null, // newest first, so this is the latest
    }
  })

  res.json({ people, alerts, sessions: sessions.map((s) => sessionForGuardian(s, walkerIds)) })
}

// GET /api/guardian/tracks/:id → { track, start }
// start = where the walk began (from the walk session), for the route line on the map
export async function getTrack(req, res) {
  await markOverdueWalks()
  const track = await findMyTrack(req.user._id, req.params.id)
  const session = await WalkSession.findById(track.sessionId)
  const start = session?.members?.get(track.ownerUid)?.start || null
  res.json({ track: await trackForGuardian(track), start })
}

// POST /api/guardian/tracks/:id/safe → "I've spoken to them, they're safe"
export async function markTrackSafe(req, res) {
  const track = await findMyTrack(req.user._id, req.params.id)
  if (!['sos', 'overdue'].includes(track.status)) {
    throw new HttpError(400, 'Only an SOS or overdue walk can be marked as safe.')
  }
  track.status = 'safe'
  track.updatedAt = new Date()
  await track.save()
  await Alert.updateMany({ trackId: track._id, seen: false }, { seen: true }) // their alerts are handled
  res.json({ track: await trackForGuardian(track) })
}

// POST /api/guardian/alerts/:id/seen
export async function markAlertSeen(req, res) {
  const alert = await Alert.findById(req.params.id)
  const walkerIds = await myWalkerIds(req.user._id)
  if (!alert || !walkerIds.includes(alert.uid)) throw new HttpError(404, 'Alert not found.')
  alert.seen = true
  await alert.save()
  res.json({ alert })
}

// POST /api/guardian/alerts/seen-all → marks all MY walkers' alerts as seen
export async function markAllAlertsSeen(req, res) {
  const walkerIds = await myWalkerIds(req.user._id)
  const result = await Alert.updateMany({ uid: { $in: walkerIds }, seen: false }, { seen: true })
  res.json({ updated: result.modifiedCount })
}
