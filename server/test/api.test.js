// api.test.js — end-to-end tests for the API.   Run:  cd server && npm test
//
// They use a SEPARATE database called "nightowl_test" on the same cluster as MONGODB_URI
// (server/.env). The real "nightowl" database is never opened. The test database is
// emptied before the tests and deleted after them.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'

const TEST_DB = 'nightowl_test'

// Empty every collection of the TEST database (the test user may not drop whole databases)
async function emptyTestDatabase() {
  if (mongoose.connection.name !== TEST_DB) throw new Error('Refusing to empty a database that is not nightowl_test')
  const collections = await mongoose.connection.db.listCollections().toArray()
  for (const { name } of collections) {
    if (name.startsWith('system.')) continue
    await mongoose.connection.db.collection(name).drop().catch(() => mongoose.connection.db.collection(name).deleteMany({}))
  }
}

// MONGODB_URI with its database name swapped for nightowl_test
function testUri() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI is not set in server/.env — the tests need a cluster to create nightowl_test on.')
  const url = new URL(uri)
  url.pathname = `/${TEST_DB}`
  return url.toString()
}

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-the-check-0123456789'
process.env.CLIENT_URL = 'http://localhost:5173'
delete process.env.OTP_DEMO_MODE
delete process.env.DEMO_MODE
delete process.env.VERCEL
process.env.NODE_ENV = 'test'

let server, base, models, signToken, markOverdueWalks, resetArrivalCheckTimer
const PASSWORD = 'Passw0rd1'

// ---------- helpers ----------
async function call(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  return { status: res.status, data }
}

let n = 0
// A user straight in the database (registering through the API would hit the register rate limit)
async function makeUser({ role = 'user', gender = 'female', verified = true, email } = {}) {
  n++
  const user = await models.User.create({
    name: `Test Person ${'abcdefghijklmnopqrstuvwxyz'[n % 26]}${'abcdefghijklmnopqrstuvwxyz'[Math.floor(n / 26) % 26]}`,
    email: email || `person${n}@test.edu.pk`,
    phone: `0300-${String(1000000 + n)}`,
    gender,
    cnicLast4: gender === 'female' ? '1112' : '1113',
    role,
    verified,
  })
  return { user, token: signToken(user) }
}

const CAMPUS = { lat: 33.7463, lng: 72.7867, address: 'COMSATS University, Wah Campus' }
const LALARUKH = { lat: 33.7598, lng: 72.7702, address: 'Lalarukh Colony, Wah Cantt' }
const near = (p, d) => ({ lat: p.lat + d, lng: p.lng + d, address: p.address })
const inMinutes = (m) => new Date(Date.now() + m * 60000).toISOString()

async function postWalk(token, d = 0, minutes = 10) {
  return call('POST', '/walker/walk', { token, body: { start: near(CAMPUS, d), destination: near(LALARUKH, d), departAt: inMinutes(minutes) } })
}

// Catch the "verify your email" link the mailer prints in development
function captureLinks() {
  const links = []
  const original = console.log
  console.log = (...args) => {
    const text = args.join(' ')
    const m = text.match(/verify-email\?token=([a-f0-9]{64})/)
    if (m) links.push(m[1])
    else original(...args)
  }
  return { links, restore: () => (console.log = original) }
}

before(async () => {
  process.env.MONGODB_URI = testUri()
  const { connectDatabase } = await import('../src/config/db.js') // handles Atlas DNS quirks
  if (!(await connectDatabase())) throw new Error('Could not connect to the test database.')
  // Safety: stop unless we really are in the test database
  assert.equal(mongoose.connection.name, TEST_DB)
  await emptyTestDatabase() // start empty
  models = await import('../src/models/index.js')
  for (const Model of Object.values(models)) await Model.createIndexes()
  ;({ signToken } = await import('../src/utils/tokens.js'))
  ;({ markOverdueWalks, resetArrivalCheckTimer } = await import('../src/utils/arrivalCheck.js'))
  const { default: app } = await import('../src/app.js')
  server = app.listen(0)
  base = `http://127.0.0.1:${server.address().port}/api`
})

after(async () => {
  server?.close()
  if (mongoose.connection.name === TEST_DB) await emptyTestDatabase()
  await mongoose.disconnect()
})

// ===================== 1. demo / OTP =====================
test('config never sends passwords; phone login off by default', async () => {
  const { data } = await call('GET', '/config')
  assert.equal(data.phoneLogin, false)
  assert.equal(data.demoMode, false)
  process.env.DEMO_MODE = 'true'
  const demo = (await call('GET', '/config')).data
  delete process.env.DEMO_MODE
  assert.ok(demo.demoAccounts.length > 0)
  for (const a of demo.demoAccounts) assert.deepEqual(Object.keys(a).sort(), ['email', 'role'])
})

test('OTP demo mode can never be on in production / on Vercel', async () => {
  const { isOtpDemoMode } = await import('../src/utils/demo.js')
  process.env.OTP_DEMO_MODE = 'true'
  assert.equal(isOtpDemoMode(), true)
  process.env.VERCEL = '1'
  assert.equal(isOtpDemoMode(), false)
  delete process.env.VERCEL
  process.env.NODE_ENV = 'production'
  assert.equal(isOtpDemoMode(), false)
  process.env.NODE_ENV = 'test'
  delete process.env.OTP_DEMO_MODE
  const { status } = await call('POST', '/auth/otp/request', { body: { phone: '0300-1234567', role: 'user' } })
  assert.equal(status, 503)
})

// ===================== 3. email verification =====================
test('register → unverified, cannot post a walk; link verifies once; guardian linked only after verifying', async () => {
  const cap = captureLinks()
  try {
    // A walker who already has the guardian's email in their circle
    const walker = await makeUser()
    await call('POST', '/walker/contacts', {
      token: walker.token,
      body: { name: 'Mother Person', phone: '0300-7654321', email: 'mother@test.edu.pk', relation: 'Mother' },
    })

    const reg = await call('POST', '/auth/register', {
      body: { name: 'Mother Person', email: 'mother@test.edu.pk', password: PASSWORD, cnic: '35202-1234567-2', genderConfirmed: true, role: 'guardian' },
    })
    assert.equal(reg.status, 201)
    assert.equal(reg.data.user.verified, false)
    assert.equal(reg.data.emailSent, true)
    assert.equal(cap.links.length, 1)

    // An unverified guardian can't open the dashboard
    let overview = await call('GET', '/guardian/overview', { token: reg.data.token })
    assert.equal(overview.status, 403)

    // An unverified WALKER can't post a walk
    const regW = await call('POST', '/auth/register', {
      body: { name: 'New Walker', email: 'newwalker@test.edu.pk', password: PASSWORD, cnic: '35202-1234567-4', genderConfirmed: true, role: 'user' },
    })
    const blocked = await postWalk(regW.data.token)
    assert.equal(blocked.status, 403)

    // Open the guardian's link → verified + linked; the link works only once
    const ok = await call('POST', '/auth/verify-email', { body: { token: cap.links[0] } })
    assert.equal(ok.status, 200)
    assert.equal(ok.data.user.verified, true)
    const again = await call('POST', '/auth/verify-email', { body: { token: cap.links[0] } })
    assert.equal(again.status, 400)
    overview = await call('GET', '/guardian/overview', { token: reg.data.token })
    assert.equal(overview.data.people.length, 1)

    // Resend gives a new, working link
    const resend = await call('POST', '/auth/verify-email/resend', { token: regW.data.token })
    assert.equal(resend.data.emailSent, true)
    const ok2 = await call('POST', '/auth/verify-email', { body: { token: cap.links.at(-1) } })
    assert.equal(ok2.data.user.verified, true)
  } finally {
    cap.restore()
  }
})

// ===================== 4. propose / accept flow =====================
test('ranked candidates, send → they see it → accept starts the walk; no phone numbers shared', async () => {
  const a = await makeUser()
  const b = await makeUser()
  const man = await makeUser({ gender: 'male' })
  await postWalk(a.token, 0)
  await postWalk(b.token, 0.001)
  await postWalk(man.token, 0)

  const walkA = (await call('GET', '/walker/walk', { token: a.token })).data
  const cand = walkA.candidates.find((c) => c.uid === b.user._id)
  assert.ok(cand, 'B is a candidate for A')
  assert.ok(!walkA.candidates.some((c) => c.uid === man.user._id), 'never a different gender')
  assert.ok(cand.score > 0 && cand.score <= 100)
  assert.equal(cand.phone, undefined)

  const sent = await call('POST', '/walker/walk/proposals', { token: a.token, body: { requestId: cand.requestId } })
  assert.equal(sent.data.result, 'sent')
  const again = await call('POST', '/walker/walk/proposals', { token: a.token, body: { requestId: cand.requestId } })
  assert.equal(again.data.result, 'alreadySent')

  const walkB = (await call('GET', '/walker/walk', { token: b.token })).data
  const incoming = walkB.candidates.find((c) => c.uid === a.user._id)
  assert.equal(incoming.state, 'sentByThem')
  assert.equal(walkB.incoming, 1)

  // A can't accept her own request
  const self = await call('POST', `/walker/walk/proposals/${incoming.sessionId}/accept`, { token: a.token })
  assert.equal(self.status, 404)

  const accepted = await call('POST', `/walker/walk/proposals/${incoming.sessionId}/accept`, { token: b.token })
  assert.equal(accepted.status, 200)
  assert.ok(accepted.data.session)
  assert.equal(accepted.data.partner.phone, undefined)
  assert.equal(accepted.data.partner.track.ownerPhone, undefined)
  assert.equal(accepted.data.myTrack.ownerPhone, undefined)

  const nowA = (await call('GET', '/walker/walk', { token: a.token })).data
  assert.equal(nowA.partner.name, b.user.name)
})

test('two people sending each other a request at the same moment end up in ONE walk', async () => {
  const c = await makeUser()
  const d = await makeUser()
  await postWalk(c.token, 0.01)
  await postWalk(d.token, 0.0101)
  const reqD = (await call('GET', '/walker/walk', { token: c.token })).data.candidates.find((x) => x.uid === d.user._id)
  const reqC = (await call('GET', '/walker/walk', { token: d.token })).data.candidates.find((x) => x.uid === c.user._id)

  const [r1, r2] = await Promise.all([
    call('POST', '/walker/walk/proposals', { token: c.token, body: { requestId: reqD.requestId } }),
    call('POST', '/walker/walk/proposals', { token: d.token, body: { requestId: reqC.requestId } }),
  ])
  assert.deepEqual([r1.data.result, r2.data.result].sort(), ['matched', 'sent'])
  const sessions = await models.WalkSession.find({ participants: { $all: [c.user._id, d.user._id] } })
  assert.equal(sessions.filter((s) => s.status === 'active').length, 1)
  assert.equal(sessions.filter((s) => s.status === 'proposed').length, 0)
  assert.equal(await models.LiveTrack.countDocuments({ ownerUid: { $in: [c.user._id, d.user._id] } }), 2)
})

test('one person accepting two requests at once joins only one walk', async () => {
  const f = await makeUser()
  const e = await makeUser()
  const g = await makeUser()
  await postWalk(f.token, 0.02)
  await postWalk(e.token, 0.0201)
  await postWalk(g.token, 0.0202)
  for (const sender of [e, g]) {
    const target = (await call('GET', '/walker/walk', { token: sender.token })).data.candidates.find((x) => x.uid === f.user._id)
    await call('POST', '/walker/walk/proposals', { token: sender.token, body: { requestId: target.requestId } })
  }
  const incoming = (await call('GET', '/walker/walk', { token: f.token })).data.candidates.filter((x) => x.state === 'sentByThem')
  assert.equal(incoming.length, 2)
  const results = await Promise.all(
    incoming.map((c) => call('POST', `/walker/walk/proposals/${c.sessionId}/accept`, { token: f.token })),
  )
  assert.equal(results.filter((r) => r.status === 200).length, 1)
  assert.equal(await models.LiveTrack.countDocuments({ ownerUid: f.user._id }), 1)
  assert.equal(await models.WalkSession.countDocuments({ participants: f.user._id, status: 'active' }), 1)
})

test('decline and withdraw', async () => {
  const h = await makeUser()
  const i = await makeUser()
  await postWalk(h.token, 0.03)
  await postWalk(i.token, 0.0301)
  const target = (await call('GET', '/walker/walk', { token: h.token })).data.candidates.find((x) => x.uid === i.user._id)
  await call('POST', '/walker/walk/proposals', { token: h.token, body: { requestId: target.requestId } })
  let mine = (await call('GET', '/walker/walk', { token: h.token })).data.candidates.find((x) => x.uid === i.user._id)
  const w = await call('POST', `/walker/walk/proposals/${mine.sessionId}/withdraw`, { token: h.token })
  assert.equal(w.status, 200)
  assert.equal(w.data.candidates.find((x) => x.uid === i.user._id).state, 'none')

  await call('POST', '/walker/walk/proposals', { token: h.token, body: { requestId: target.requestId } })
  const theirs = (await call('GET', '/walker/walk', { token: i.token })).data.candidates.find((x) => x.uid === h.user._id)
  const dcl = await call('POST', `/walker/walk/proposals/${theirs.sessionId}/decline`, { token: i.token })
  assert.equal(dcl.status, 200)
  mine = (await call('GET', '/walker/walk', { token: h.token })).data.candidates.find((x) => x.uid === i.user._id)
  assert.equal(mine.state, 'none')
})

// ===================== 5. chat =====================
async function walkingPair(offset) {
  const p = await makeUser()
  const q = await makeUser()
  await postWalk(p.token, offset)
  await postWalk(q.token, offset + 0.0001)
  const t = (await call('GET', '/walker/walk', { token: p.token })).data.candidates.find((x) => x.uid === q.user._id)
  await call('POST', '/walker/walk/proposals', { token: p.token, body: { requestId: t.requestId } })
  const inc = (await call('GET', '/walker/walk', { token: q.token })).data.candidates.find((x) => x.uid === p.user._id)
  const state = (await call('POST', `/walker/walk/proposals/${inc.sessionId}/accept`, { token: q.token })).data
  return { p, q, sessionId: state.session.id }
}

test('chat: only the two walkers; closed after the walk ends', async () => {
  const { p, q, sessionId } = await walkingPair(0.04)
  const outsider = await makeUser()
  const sent = await call('POST', `/chat/${sessionId}/messages`, { token: p.token, body: { text: "I'm at the main gate" } })
  assert.equal(sent.status, 201)
  const read = await call('GET', `/chat/${sessionId}/messages`, { token: q.token })
  assert.equal(read.data.messages.length, 1)
  assert.equal(read.data.messages[0].text, "I'm at the main gate")
  const newer = await call('GET', `/chat/${sessionId}/messages?after=${encodeURIComponent(read.data.messages[0].createdAt)}`, { token: q.token })
  assert.equal(newer.data.messages.length, 0)
  assert.equal((await call('GET', `/chat/${sessionId}/messages`, { token: outsider.token })).status, 404)
  assert.equal((await call('POST', `/chat/${sessionId}/messages`, { token: p.token, body: { text: '   ' } })).status, 400)
  await call('POST', '/walker/walk/cancel', { token: p.token })
  assert.equal((await call('POST', `/chat/${sessionId}/messages`, { token: q.token, body: { text: 'hi' } })).status, 409)
})

// ===================== 2. privacy =====================
test("guardian sees only their own walker's data, never the partner's", async () => {
  const guardian = await makeUser({ role: 'guardian', email: 'guard2@test.edu.pk' })
  const { p, q } = await walkingPair(0.05)
  await call('POST', '/walker/contacts', {
    token: p.token,
    body: { name: 'Guard Person', phone: '0300-1112223', email: 'guard2@test.edu.pk', relation: 'Aunt' },
  })
  const { data } = await call('GET', '/guardian/overview', { token: guardian.token })
  assert.equal(data.people.length, 1)
  const session = data.sessions[0]
  assert.ok(session.members[p.user._id].destination, "own walker's details")
  assert.deepEqual(Object.keys(session.members[q.user._id]), ['name'], "partner's name only")
  const track = await call('GET', `/guardian/tracks/${data.people[0].track.id}`, { token: guardian.token })
  assert.equal(track.data.track.ownerPhone, p.user.phone, 'guardian may call their own walker')
  // Partner's track → 404 for this guardian
  const partnerTrack = await models.LiveTrack.findOne({ ownerUid: q.user._id })
  assert.equal((await call('GET', `/guardian/tracks/${partnerTrack._id}`, { token: guardian.token })).status, 404)
})

test('old tracks with a stored phone number never send it', async () => {
  await models.LiveTrack.collection.insertOne({
    _id: 'old-track', ownerUid: 'x', ownerName: 'Old', ownerPhone: '0300-0000000', sessionId: 's', status: 'arrived',
    location: { lat: 1, lng: 1 }, destination: { lat: 1, lng: 1, address: 'A' }, expectedArrivalAt: new Date(), updatedAt: new Date(),
  })
  const t = await models.LiveTrack.findById('old-track')
  assert.equal(t.toJSON().ownerPhone, undefined)
})

// ===================== 6. races =====================
test('overdue check run many times at once creates ONE alert', async () => {
  const track = await models.LiveTrack.create({
    ownerUid: 'late', ownerName: 'Late Walker', sessionId: 'sx', location: { lat: 1, lng: 1 },
    destination: { lat: 1.01, lng: 1.01, address: 'B' }, expectedArrivalAt: new Date(Date.now() - 60000),
  })
  await Promise.all(Array.from({ length: 6 }, () => (resetArrivalCheckTimer(), markOverdueWalks())))
  assert.equal(await models.Alert.countDocuments({ trackId: track._id, type: 'overdue' }), 1)
  assert.equal((await models.LiveTrack.findById(track._id)).status, 'overdue')
})

test('both walkers arriving at the same moment completes the walk once', async () => {
  const { p, q, sessionId } = await walkingPair(0.06)
  await Promise.all([
    call('POST', '/walker/walk/arrived', { token: p.token }),
    call('POST', '/walker/walk/arrived', { token: q.token }),
  ])
  const s = await models.WalkSession.findById(sessionId)
  assert.equal(s.status, 'completed')
  for (const u of [p, q]) assert.equal((await models.User.findById(u.user._id)).walksCompleted, 1)
})

// ===================== 7. rate limit in MongoDB =====================
test('login rate limit is counted in MongoDB', async () => {
  const results = []
  for (let k = 0; k < 11; k++) {
    results.push((await call('POST', '/auth/login', { body: { email: 'nobody@test.edu.pk', password: 'wrong' } })).status)
  }
  assert.equal(results.at(-1), 429)
  const counter = await models.RateLimit.findOne({ _id: /^login:/ })
  assert.ok(counter.count >= 11)
})

// ===================== seed still valid =====================
test('demo seed loads with the new schemas; demo logins only with env passwords', async () => {
  const { seedDatabase } = await import('../src/seed/seedDatabase.js')
  const first = await seedDatabase()
  assert.equal(first.demoLoginsSkipped, 4)
  process.env.DEMO_WALKER_PASSWORD = 'WalkDemo123'
  process.env.DEMO_GUARDIAN_PASSWORD = 'GuardDemo123'
  const second = await seedDatabase()
  assert.equal(second.demoLoginsSkipped, 0)
  const login = await models.User.findById('u01').select('+passwordHash')
  assert.ok(login.passwordHash)
  assert.equal(await models.LiveTrack.countDocuments({ ownerPhone: { $exists: true } }), 0)
})

// ===================== public stats for the home page =====================
test('GET /api/stats returns real counts only', async () => {
  const { status, data } = await call('GET', '/stats')
  assert.equal(status, 200)
  assert.deepEqual(Object.keys(data).sort(), ['members', 'organizations', 'walksCompleted'])
  assert.ok(Object.values(data).every((n) => Number.isInteger(n) && n >= 0))
})

// ===================== who needs a university email =====================
test('walkers need a .edu.pk email; guardians can use any email', async () => {
  const cnic = '35202-1234567-2'
  const walker = await call('POST', '/auth/register', {
    body: { name: 'Gmail Walker', email: 'walker.person@gmail.com', password: PASSWORD, cnic, genderConfirmed: true, role: 'user' },
  })
  assert.equal(walker.status, 400)
  assert.ok(walker.data.fields?.email || walker.data.errors?.email || JSON.stringify(walker.data).includes('.edu.pk'))

  const guardian = await call('POST', '/auth/register', {
    body: { name: 'Gmail Guardian', email: 'guardian.person@gmail.com', password: PASSWORD, cnic, genderConfirmed: true, role: 'guardian' },
  })
  assert.equal(guardian.status, 201)
  const saved = await models.User.findOne({ email: 'guardian.person@gmail.com' })
  assert.equal(saved.organization, '')
})

// ===================== trusted circle: email required, contacts can be edited =====================
test('contact needs an email; owner can edit it; others cannot', async () => {
  const { token } = await makeUser({ role: 'user' })
  const other = await makeUser({ role: 'user' })
  const good = { name: 'Mum Person', phone: '0300-1112223', email: 'mum.person@gmail.com', relation: 'Mother' }

  const noEmail = await call('POST', '/walker/contacts', { token, body: { ...good, email: '' } })
  assert.equal(noEmail.status, 400)

  const created = await call('POST', '/walker/contacts', { token, body: good })
  assert.equal(created.status, 201)
  const id = created.data.contact.id

  const edited = await call('PATCH', `/walker/contacts/${id}`, { token, body: { ...good, name: 'Mama', email: 'MAMA@gmail.com' } })
  assert.equal(edited.status, 200)
  assert.equal(edited.data.contact.name, 'Mama')
  assert.equal(edited.data.contact.email, 'mama@gmail.com')

  const wipe = await call('PATCH', `/walker/contacts/${id}`, { token, body: { ...good, email: '' } })
  assert.equal(wipe.status, 400)

  const stranger = await call('PATCH', `/walker/contacts/${id}`, { token: other.token, body: good })
  assert.equal(stranger.status, 404)
})
