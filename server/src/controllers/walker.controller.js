// walker.controller.js — everything a WALKER does (users with role "user").
//
//   Trusted circle:  list / add / remove the people who get my alerts
//   Walks:           plan a walk → the server looks for a partner → walk together
//   During a walk:   share my location, press SOS, or tap "I've arrived"
//
// MATCHING RULES (from the Night Owl design): two walkers are matched when they are
//   • the same gender
//   • starting within 1 km of each other
//   • going to places within 1.5 km of each other
//   • leaving within 30 minutes of each other
import { User, Contact, WalkRequest, WalkSession, LiveTrack, Alert } from '../models/index.js'
import { HttpError, validationError } from '../utils/httpError.js'
import { markOverdueWalks } from '../utils/arrivalCheck.js'
import { distanceKm } from '../../../src/utils/geo.js'
import { validateName, validatePhone, validateEmail } from '../../../src/utils/validation.js'

const START_KM = 1
const DESTINATION_KM = 1.5
const DEPART_MINUTES = 30
const WALKING_KMH = 4.5 // average walking speed, for the expected arrival time
const EXTRA_MINUTES = 15 // time to meet up + a safety margin

// ===========================================================================
// Trusted circle (contacts)
// ===========================================================================

// GET /api/walker/contacts
export async function listContacts(req, res) {
  res.json({ contacts: await Contact.find({ ownerUid: req.user._id }) })
}

// POST /api/walker/contacts   { name, phone, email, relation }
export async function addContact(req, res) {
  const { name = '', phone = '', email = '', relation = '' } = req.body
  validationError({
    name: validateName(name),
    phone: validatePhone(phone),
    email: email ? validateEmail(email) : '',
    relation: relation.trim() ? '' : 'Please say who this is, e.g. Mother.',
  })
  if ((await Contact.countDocuments({ ownerUid: req.user._id })) >= 10) {
    throw new HttpError(400, 'You can have at most 10 people in your trusted circle.')
  }

  // If this person already has a Night Owl guardian account, link it now —
  // they will see my walks and alerts on their dashboard straight away.
  const cleanEmail = email.trim().toLowerCase()
  const guardian = cleanEmail ? await User.findOne({ email: cleanEmail, role: 'guardian' }) : null

  const contact = await Contact.create({
    ownerUid: req.user._id,
    name: name.trim(),
    phone,
    email: cleanEmail,
    relation: relation.trim(),
    linkedUid: guardian?._id || null,
  })
  res.status(201).json({ contact })
}

// DELETE /api/walker/contacts/:id
export async function removeContact(req, res) {
  const result = await Contact.deleteOne({ _id: req.params.id, ownerUid: req.user._id })
  if (result.deletedCount === 0) throw new HttpError(404, 'Contact not found.')
  res.status(204).end()
}

// ===========================================================================
// My walk — GET /api/walker/walk
// Returns what the walker page should show:
//   { request }                     → waiting for a partner
//   { session, myTrack, partner }   → walking together right now
//   {}                              → nothing planned
// ===========================================================================
async function myWalkState(user) {
  await markOverdueWalks() // the arrival check

  // A walk in progress? (my track is still walking / sos / overdue)
  const myTrack = await LiveTrack.findOne({ ownerUid: user._id, status: { $in: ['walking', 'sos', 'overdue'] } })
  const session = myTrack && (await WalkSession.findById(myTrack.sessionId))
  if (session) {
    const partnerUid = session.participants.find((uid) => uid !== user._id)
    const partnerTrack = await LiveTrack.findOne({ sessionId: session._id, ownerUid: partnerUid })
    const partnerUser = await User.findById(partnerUid).select('name phone')
    return {
      session,
      myTrack,
      start: session.members.get(user._id)?.start || null,
      partner: { name: partnerUser?.name, phone: partnerUser?.phone, track: partnerTrack },
    }
  }

  // Waiting for a partner?
  const request = await WalkRequest.findOne({ uid: user._id, status: 'open' })
  if (request) return { request }

  return {}
}

export async function getWalk(req, res) {
  res.json(await myWalkState(req.user))
}

// ===========================================================================
// Plan a walk — POST /api/walker/walk   { start, destination, departAt }
// start / destination = { lat, lng, address }
// ===========================================================================
function checkPlace(place, label) {
  const ok =
    place &&
    typeof place.lat === 'number' &&
    typeof place.lng === 'number' &&
    Math.abs(place.lat) <= 90 &&
    Math.abs(place.lng) <= 180 &&
    typeof place.address === 'string' &&
    place.address.trim().length > 0
  return ok ? '' : `Please choose your ${label}.`
}

export async function planWalk(req, res) {
  const { start, destination, departAt } = req.body
  const depart = new Date(departAt)
  const minutesAway = (depart - Date.now()) / 60000
  validationError({
    start: checkPlace(start, 'starting point'),
    destination: checkPlace(destination, 'destination'),
    departAt: Number.isNaN(depart.getTime())
      ? 'Please choose when you are leaving.'
      : minutesAway < -15 || minutesAway > 24 * 60
        ? 'Choose a time between now and 24 hours from now.'
        : '',
  })
  if (distanceKm(start, destination) < 0.1) {
    throw new HttpError(400, 'Your destination is too close to your starting point.')
  }
  if (!req.user.verified) {
    throw new HttpError(403, 'Your account must be verified by the Night Owl team before you can post a walk.')
  }
  const current = await myWalkState(req.user)
  if (current.request || current.session) {
    throw new HttpError(409, 'You already have a walk planned. Cancel it first to plan a new one.')
  }

  const request = await WalkRequest.create({
    uid: req.user._id,
    userName: req.user.name,
    gender: req.user.gender,
    start,
    destination,
    departAt: depart,
  })

  await tryToMatch(request)
  res.status(201).json(await myWalkState(req.user))
}

// Look for a partner who fits all four rules; if found, start the walk for both.
async function tryToMatch(request) {
  const windowMs = DEPART_MINUTES * 60000
  const candidates = await WalkRequest.find({
    status: 'open',
    gender: request.gender, // same gender only
    uid: { $ne: request.uid },
    departAt: { $gte: new Date(request.departAt - windowMs), $lte: new Date(+request.departAt + windowMs) },
  }).sort({ departAt: 1 }) // earliest leaver first

  const match = candidates.find(
    (other) =>
      distanceKm(request.start, other.start) <= START_KM &&
      distanceKm(request.destination, other.destination) <= DESTINATION_KM,
  )
  if (match) await startWalkTogether(request, match)
}

// A match was found: create ONE walk session for the pair, then a live track for each walker
async function startWalkTogether(a, b) {
  // They leave at the later of the two times (or now, if both times have passed)
  const departAt = new Date(Math.max(+a.departAt, +b.departAt, Date.now()))
  const session = await WalkSession.create({ participants: [a.uid, b.uid], status: 'active', departAt })

  const memberA = await startTrack(a, b.userName, session, departAt)
  const memberB = await startTrack(b, a.userName, session, departAt)
  session.members = { [a.uid]: memberA, [b.uid]: memberB }
  await session.save()
}

// One walker's part of the walk: their live track (what guardians follow), and their
// request marked "active". Returns their entry for the session's "members".
async function startTrack(request, partnerName, session, departAt) {
  const walker = await User.findById(request.uid).select('name phone')

  // Expected arrival = leaving time + walking time at 4.5 km/h + 15 minutes spare
  const minutes = (distanceKm(request.start, request.destination) / WALKING_KMH) * 60 + EXTRA_MINUTES
  const expectedArrivalAt = new Date(+departAt + minutes * 60000)
  const startPoint = { lat: request.start.lat, lng: request.start.lng }

  const track = await LiveTrack.create({
    ownerUid: request.uid,
    ownerName: walker.name,
    ownerPhone: walker.phone,
    partnerName,
    sessionId: session._id,
    location: startPoint,
    destination: request.destination,
    expectedArrivalAt,
  })

  request.status = 'active'
  request.sessionId = session._id
  await request.save()

  return {
    name: walker.name,
    start: request.start,
    destination: request.destination,
    location: startPoint,
    arrivalDeadline: expectedArrivalAt,
    trackId: track._id,
  }
}

// ===========================================================================
// During the walk
// ===========================================================================

// The walker's current live track, or a clear error
async function myActiveTrack(user) {
  const track = await LiveTrack.findOne({ ownerUid: user._id, status: { $in: ['walking', 'sos', 'overdue'] } })
  if (!track) throw new HttpError(404, "You don't have a walk in progress.")
  return track
}

// POST /api/walker/walk/location   { lat, lng }  — sent every few seconds by the browser
export async function updateLocation(req, res) {
  const { lat, lng } = req.body
  if (typeof lat !== 'number' || typeof lng !== 'number') throw new HttpError(400, 'Invalid location.')
  const track = await myActiveTrack(req.user)
  track.location = { lat, lng }
  track.updatedAt = new Date()
  await track.save()
  res.json({ track })
}

// POST /api/walker/walk/sos — alerts my trusted circle with my location
export async function pressSos(req, res) {
  const track = await myActiveTrack(req.user)
  track.status = 'sos'
  track.updatedAt = new Date()
  await track.save()
  await Alert.create({
    type: 'sos',
    uid: req.user._id,
    name: req.user.name,
    sessionId: track.sessionId,
    trackId: track._id,
    location: track.location,
  })
  res.json({ track })
}

// POST /api/walker/walk/arrived — "I've arrived safely"
export async function arrived(req, res) {
  const track = await myActiveTrack(req.user)
  track.status = 'arrived'
  track.location = { lat: track.destination.lat, lng: track.destination.lng }
  track.updatedAt = new Date()
  await track.save()

  const session = await WalkSession.findById(track.sessionId)
  const me = session.members.get(req.user._id)
  me.arrived = true
  me.location = track.location
  // When both walkers have arrived, the walk is complete
  if ([...session.members.values()].every((m) => m.arrived)) {
    session.status = 'completed'
    session.completedAt = new Date()
    await WalkRequest.updateMany({ sessionId: session._id }, { status: 'completed' })
    await User.updateMany({ _id: { $in: session.participants } }, { $inc: { walksCompleted: 1 } })
  }
  await session.save()
  res.json({ track })
}

// POST /api/walker/walk/cancel — cancel a planned walk, or stop a walk in progress
export async function cancelWalk(req, res) {
  const request = await WalkRequest.findOne({ uid: req.user._id, status: 'open' })
  if (request) {
    request.status = 'cancelled'
    await request.save()
    return res.json({ message: 'Your planned walk was cancelled.' })
  }

  const track = await myActiveTrack(req.user)
  track.status = 'safe' // the walker ended it themselves
  track.updatedAt = new Date()
  await track.save()
  await WalkSession.updateOne({ _id: track.sessionId }, { status: 'cancelled' })
  await WalkRequest.updateMany({ sessionId: track.sessionId }, { status: 'cancelled' })
  // The partner's walk ends too, so nobody gets a false "overdue" alert
  await LiveTrack.updateMany(
    { sessionId: track.sessionId, status: 'walking' },
    { status: 'safe', updatedAt: new Date() },
  )
  res.json({ message: 'Your walk was ended.' })
}
