// walker.controller.js — everything a WALKER does (users with role "user").
//
//   Trusted circle:  list / add / remove the people who get my alerts
//   Walks (same flow as the mobile app):
//     1. post a walk request (from, to, when)
//     2. see a RANKED list of possible partners (utils/matcher.js)
//     3. send one of them a walk request — they accept or decline (I can withdraw)
//        If they had already sent ME a request, sending one back matches us at once.
//     4. accepted → the walk starts for both: live tracks, map, chat, SOS, "I've arrived"
//
// Every step that changes who is walking with whom is a single ATOMIC database update
// ("only if it is still open / still proposed"), so two people pressing buttons at the
// same moment can never end up in two walks at once.
import { User, Contact, WalkRequest, WalkSession, LiveTrack, Alert } from '../models/index.js'
import { pairKeyOf } from '../models/WalkSession.js'
import { HttpError, validationError } from '../utils/httpError.js'
import { emailTrustedCircle } from '../utils/sosEmail.js'
import { markOverdueWalks } from '../utils/arrivalCheck.js'
import { compare, rankMatches, TIME_WINDOW_MIN } from '../utils/matcher.js'
import { distanceKm } from '../../../src/utils/geo.js'
import { validateName, validatePhone, validateEmail } from '../../../src/utils/validation.js'

const WALKING_KMH = 4.5 // average walking speed, for the expected arrival time
const EXTRA_MINUTES = 15 // time to meet up + a safety margin
const ACTIVE_TRACK = ['walking', 'sos', 'overdue']

// ===========================================================================
// Trusted circle (contacts)
// ===========================================================================

// GET /api/walker/contacts
export async function listContacts(req, res) {
  res.json({ contacts: await Contact.find({ ownerUid: req.user._id }) })
}

// Checks the 4 fields of a contact. The email is required: it is how SOS emails reach them
// and how their guardian account gets linked.
function validateContactBody(body) {
  const { name = '', phone = '', email = '', relation = '' } = body
  validationError({
    name: validateName(name),
    phone: validatePhone(phone),
    email: validateEmail(email),
    relation: relation.trim() ? '' : 'Please say who this is, e.g. Mother.',
  })
}

// POST /api/walker/contacts   { name, phone, email, relation }
export async function addContact(req, res) {
  const { name = '', phone = '', email = '', relation = '' } = req.body
  validateContactBody(req.body)
  if ((await Contact.countDocuments({ ownerUid: req.user._id })) >= 10) {
    throw new HttpError(400, 'You can have at most 10 people in your trusted circle.')
  }

  // If this person already has a VERIFIED Night Owl guardian account, link it now —
  // they will see my walks and alerts on their dashboard straight away.
  // (Unverified accounts are linked later, when they verify their email.)
  const cleanEmail = email.trim().toLowerCase()
  const guardian = cleanEmail ? await User.findOne({ email: cleanEmail, role: 'guardian', verified: true }) : null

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

// PATCH /api/walker/contacts/:id   { name, phone, email, relation } — edit one of MY contacts
export async function updateContact(req, res) {
  validateContactBody(req.body)
  const contact = await Contact.findOne({ _id: req.params.id, ownerUid: req.user._id })
  if (!contact) throw new HttpError(404, 'Contact not found.')

  const { name, phone, email, relation } = req.body
  const cleanEmail = email.trim().toLowerCase()
  // A different email means a different person: link again from scratch
  if (cleanEmail !== contact.email) {
    const guardian = await User.findOne({ email: cleanEmail, role: 'guardian', verified: true })
    contact.linkedUid = guardian?._id || null
  }
  contact.name = name.trim()
  contact.phone = phone
  contact.email = cleanEmail
  contact.relation = relation.trim()
  await contact.save()
  res.json({ contact })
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
//   {}                                         → nothing planned
//   { request, candidates, incoming }          → looking for a partner
//   { session, myTrack, start, partner }       → walking together right now
// ===========================================================================

// A candidate as the walker sees them: name, places and distances — no phone, no exact start point
function candidateView(match, proposal, me) {
  const { request } = match
  let state = 'none'
  if (proposal) state = proposal.proposedBy === me ? 'sentByMe' : 'sentByThem'
  return {
    requestId: request._id,
    uid: request.uid,
    name: request.userName,
    startAddress: request.start.address,
    destinationAddress: request.destination.address,
    departAt: request.departAt,
    startDistance: Math.round(match.startDistance),
    destinationDistance: Math.round(match.destinationDistance),
    minutesApart: match.minutesApart,
    score: match.score,
    state, // none | sentByMe | sentByThem
    sessionId: proposal?._id || null,
  }
}

async function findCandidates(user, request) {
  const windowMs = TIME_WINDOW_MIN * 60000
  const others = await WalkRequest.find({
    status: 'open',
    gender: request.gender, // same gender only
    uid: { $ne: user._id },
    departAt: { $gte: new Date(+request.departAt - windowMs), $lte: new Date(+request.departAt + windowMs) },
  })
  // Blocked accounts never appear as partners
  const blocked = new Set(
    (await User.find({ _id: { $in: others.map((o) => o.uid) }, blocked: true }).select('_id')).map((u) => u._id),
  )
  const ranked = rankMatches(
    request,
    others.filter((o) => !blocked.has(o.uid)),
  )

  // Open proposals between me and anyone → "request sent" / "wants to walk with you"
  const proposals = await WalkSession.find({ status: 'proposed', participants: user._id })
  const proposalWith = (uid) => proposals.find((p) => p.participants.includes(uid))

  const candidates = ranked.map((m) => candidateView(m, proposalWith(m.request.uid), user._id))
  const incoming = candidates.filter((c) => c.state === 'sentByThem').length
  return { candidates, incoming }
}

async function myWalkState(user) {
  await markOverdueWalks() // the arrival check

  // A walk in progress? (my track is still walking / sos / overdue)
  const myTrack = await LiveTrack.findOne({ ownerUid: user._id, status: { $in: ACTIVE_TRACK } })
  const session = myTrack && (await WalkSession.findById(myTrack.sessionId))
  if (session) {
    const partnerUid = session.participants.find((uid) => uid !== user._id)
    const partnerTrack = await LiveTrack.findOne({ sessionId: session._id, ownerUid: partnerUid })
    return {
      session,
      myTrack,
      start: session.members.get(user._id)?.start || null,
      // The partner's name and live position only. Never their phone number (same as the mobile app).
      partner: { uid: partnerUid, name: session.members.get(partnerUid)?.name, track: partnerTrack },
    }
  }

  // Looking for a partner?
  const request = await WalkRequest.findOne({ uid: user._id, status: 'open' })
  if (request) return { request, ...(await findCandidates(user, request)) }

  return {}
}

export async function getWalk(req, res) {
  res.json(await myWalkState(req.user))
}

// ===========================================================================
// Post a walk request — POST /api/walker/walk   { start, destination, departAt }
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
    throw new HttpError(403, 'Please verify your email first — open the link we sent you, or ask for a new one.')
  }
  const current = await myWalkState(req.user)
  if (current.request || current.session) {
    throw new HttpError(409, 'You already have a walk planned. Cancel it first to plan a new one.')
  }

  await WalkRequest.create({
    uid: req.user._id,
    userName: req.user.name,
    gender: req.user.gender,
    start: { lat: start.lat, lng: start.lng, address: start.address.trim() },
    destination: { lat: destination.lat, lng: destination.lng, address: destination.address.trim() },
    departAt: depart,
  })
  res.status(201).json(await myWalkState(req.user))
}

// ===========================================================================
// Walk requests between two walkers (the mobile app's propose / accept / decline)
// ===========================================================================

// POST /api/walker/walk/proposals   { requestId }  → { result, ...walk state }
// result: sent | alreadySent | matched (they had asked me first, so we're walking now)
export async function proposeWalk(req, res) {
  const me = req.user
  const mine = await WalkRequest.findOne({ uid: me._id, status: 'open' })
  if (!mine) throw new HttpError(409, 'Post your own walk first, then send a request.')
  const theirs = await WalkRequest.findOne({ _id: req.body.requestId, status: 'open' })
  if (!theirs || !compare(mine, theirs)) {
    throw new HttpError(409, 'This person is no longer looking for a partner on your route.')
  }
  const them = await User.findById(theirs.uid).select('blocked')
  if (!them || them.blocked) throw new HttpError(409, 'This person is no longer looking for a partner on your route.')

  const result = await sendOrAccept(me, mine, theirs)
  res.status(result === 'sent' ? 201 : 200).json({ result, ...(await myWalkState(me)) })
}

async function sendOrAccept(me, mine, theirs, retried = false) {
  const pairKey = pairKeyOf(me._id, theirs.uid)
  const existing = await WalkSession.findOne({ pairKey, status: 'proposed' })
  if (existing) {
    if (existing.proposedBy === me._id) return 'alreadySent'
    await startWalkTogether(existing._id, me._id) // they asked first → accept it
    return 'matched'
  }

  try {
    await WalkSession.create({
      participants: [me._id, theirs.uid],
      pairKey,
      status: 'proposed',
      proposedBy: me._id,
      departAt: new Date(Math.max(+mine.departAt, +theirs.departAt)),
      members: {
        [me._id]: { name: me.name, requestId: mine._id, start: mine.start, destination: mine.destination },
        [theirs.uid]: { name: theirs.userName, requestId: theirs._id, start: theirs.start, destination: theirs.destination },
      },
    })
    return 'sent'
  } catch (err) {
    // 11000: they sent me a request at the very same moment → the unique index stopped a
    // second proposal. Look again: theirs is there now, so this becomes an accept.
    if (err.code === 11000 && !retried) return sendOrAccept(me, mine, theirs, true)
    throw err
  }
}

// POST /api/walker/walk/proposals/:id/accept — only the person who RECEIVED the request
export async function acceptProposal(req, res) {
  await startWalkTogether(req.params.id, req.user._id)
  res.json(await myWalkState(req.user))
}

// POST /api/walker/walk/proposals/:id/decline — the receiver says no
export async function declineProposal(req, res) {
  const session = await WalkSession.findOneAndUpdate(
    { _id: req.params.id, status: 'proposed', participants: req.user._id, proposedBy: { $ne: req.user._id } },
    { status: 'declined' },
  )
  if (!session) throw new HttpError(404, 'This walk request is no longer waiting for an answer.')
  res.json(await myWalkState(req.user))
}

// POST /api/walker/walk/proposals/:id/withdraw — the sender takes it back
export async function withdrawProposal(req, res) {
  const session = await WalkSession.findOneAndUpdate(
    { _id: req.params.id, status: 'proposed', proposedBy: req.user._id },
    { status: 'cancelled' },
  )
  if (!session) throw new HttpError(404, 'This walk request is no longer waiting for an answer.')
  res.json(await myWalkState(req.user))
}

// Accept a proposal and start the walk for both people.
//   1. claim the proposal (proposed → active): only ONE accept can win
//   2. claim both walk requests (open → active): fails if either person is already walking
//   3. create a live track for each walker
async function startWalkTogether(sessionId, acceptorUid) {
  const now = new Date()
  const session = await WalkSession.findOneAndUpdate(
    { _id: sessionId, status: 'proposed', participants: acceptorUid, proposedBy: { $ne: acceptorUid } },
    { status: 'active', startedAt: now, pairKey: null },
    { new: true },
  )
  if (!session) throw new HttpError(404, 'This walk request is no longer waiting for an answer.')

  const members = [...session.members.entries()]
  const claimed = []
  for (const [, member] of members) {
    const request = await WalkRequest.findOneAndUpdate(
      { _id: member.requestId, status: 'open' },
      { status: 'active', sessionId: session._id },
      { new: true },
    )
    if (!request) {
      // One of the two is no longer free → undo everything
      await WalkRequest.updateMany({ _id: { $in: claimed } }, { status: 'open', sessionId: null })
      await WalkSession.updateOne({ _id: session._id }, { status: 'cancelled' })
      throw new HttpError(409, 'Sorry — this person has already started a walk with someone else.')
    }
    claimed.push(request._id)
  }

  // They leave at the later of the two times (or now, if both times have passed)
  const departAt = new Date(Math.max(+session.departAt, Date.now()))
  for (const [uid, member] of members) {
    const partnerName = members.find(([other]) => other !== uid)[1].name
    Object.assign(member, await startTrack(uid, member, partnerName, session._id, departAt))
  }
  session.departAt = departAt
  await session.save()

  // Both are walking now: any other open proposals involving either of them are void
  await WalkSession.updateMany(
    { _id: { $ne: session._id }, status: 'proposed', participants: { $in: session.participants } },
    { status: 'cancelled' },
  )
}

// One walker's live track (what guardians follow). Returns the new fields for their session member entry.
async function startTrack(uid, member, partnerName, sessionId, departAt) {
  // Expected arrival = leaving time + walking time at 4.5 km/h + 15 minutes spare
  const minutes = (distanceKm(member.start, member.destination) / WALKING_KMH) * 60 + EXTRA_MINUTES
  const expectedArrivalAt = new Date(+departAt + minutes * 60000)
  const startPoint = { lat: member.start.lat, lng: member.start.lng }

  const track = await LiveTrack.create({
    ownerUid: uid,
    ownerName: member.name,
    partnerName,
    sessionId,
    location: startPoint,
    destination: member.destination,
    expectedArrivalAt,
  })
  return { location: startPoint, arrivalDeadline: expectedArrivalAt, trackId: track._id }
}

// ===========================================================================
// During the walk
// ===========================================================================

// The walker's current live track, or a clear error
async function myActiveTrack(user) {
  const track = await LiveTrack.findOne({ ownerUid: user._id, status: { $in: ACTIVE_TRACK } })
  if (!track) throw new HttpError(404, "You don't have a walk in progress.")
  return track
}

// POST /api/walker/walk/location   { lat, lng }  — sent every few seconds by the browser
export async function updateLocation(req, res) {
  const { lat, lng } = req.body
  if (typeof lat !== 'number' || typeof lng !== 'number' || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new HttpError(400, 'Invalid location.')
  }
  const track = await myActiveTrack(req.user)
  track.location = { lat, lng }
  track.updatedAt = new Date()
  await track.save()
  res.json({ track })
}

// POST /api/walker/walk/sos   { lat?, lng? } — alerts my trusted circle with my location
export async function pressSos(req, res) {
  const track = await myActiveTrack(req.user)
  let locationTime = track.updatedAt // when the position was last saved
  // A fresh GPS reading sent with the SOS replaces the old one. A bad or missing reading
  // is ignored, never an error: the SOS itself must always go through.
  const { lat, lng } = req.body || {}
  if (typeof lat === 'number' && typeof lng === 'number' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    track.location = { lat, lng }
    locationTime = new Date()
  }
  track.status = 'sos'
  track.updatedAt = new Date()
  await track.save()
  const alert = await Alert.create({
    type: 'sos',
    uid: req.user._id,
    name: req.user.name,
    sessionId: track.sessionId,
    trackId: track._id,
    location: track.location,
  })

  // The alert is already saved, so an email problem must never make the SOS look failed
  let emailNote
  try {
    emailNote = await emailTrustedCircle(req.user, alert, locationTime)
  } catch (err) {
    console.error('SOS email failed:', err.message)
    emailNote = 'The emails could not be sent.'
  }
  res.json({ track, message: `SOS saved. ${emailNote} Call your contacts now.` })
}

// POST /api/walker/walk/arrived — "I've arrived safely"
export async function arrived(req, res) {
  const track = await myActiveTrack(req.user)
  track.status = 'arrived'
  track.location = { lat: track.destination.lat, lng: track.destination.lng }
  track.updatedAt = new Date()
  await track.save()

  // Mark only MY member entry (a targeted update, so the partner arriving at the same
  // moment can't overwrite it)
  const me = `members.${req.user._id}`
  const session = await WalkSession.findOneAndUpdate(
    { _id: track.sessionId },
    { $set: { [`${me}.arrived`]: true, [`${me}.location`]: track.location } },
    { new: true },
  )

  // Both arrived → complete the walk. The status check makes sure only one request does it.
  if (session && [...session.members.values()].every((m) => m.arrived)) {
    const completed = await WalkSession.findOneAndUpdate(
      { _id: session._id, status: 'active' },
      { status: 'completed', completedAt: new Date() },
    )
    if (completed) {
      await WalkRequest.updateMany({ sessionId: session._id }, { status: 'completed' })
      await User.updateMany({ _id: { $in: session.participants } }, { $inc: { walksCompleted: 1 } })
    }
  }
  res.json({ track })
}

// POST /api/walker/walk/cancel — cancel a posted walk, or stop a walk in progress
export async function cancelWalk(req, res) {
  const request = await WalkRequest.findOneAndUpdate({ uid: req.user._id, status: 'open' }, { status: 'cancelled' })
  if (request) {
    // My open walk requests to / from other people are void too
    await WalkSession.updateMany({ status: 'proposed', participants: req.user._id }, { status: 'cancelled' })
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
