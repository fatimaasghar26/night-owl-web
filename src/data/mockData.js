// mockData.js — builds the demo database the first time the site runs.
//
// Why a .js file and not .json? Times like "departed 10 minutes ago" must be
// worked out from the current time, and JSON can't run code. The result is
// plain JSON-style objects, saved into localStorage by dataService.js.
//
// FIELD NAMES MATCH THE MOBILE APP'S FIREBASE DATABASE EXACTLY — don't rename them.
// Collections: users, contacts, walk_requests, walk_sessions, live_tracks, alerts, reports
//
// Same-gender rule: every walk pairs women with women and men with men.
// CNIC rule: the last digit of cnicLast4 is even for women and odd for men.

// Bump this number when you change the mock data, so browsers re-seed it
export const SEED_VERSION = 2

// Logins for the website (only guardians and admins use the website).
// Passwords are hashed by dataService before they are stored.
// Firebase Authentication will replace this list later.
export const DEMO_ACCOUNTS = [
  { uid: 'g01', role: 'guardian', email: 'nasreen.khan@cuiwah.edu.pk', phone: '0300-5550101', password: 'Guardian@123' },
  { uid: 'g02', role: 'guardian', email: 'tariq.mehmood@uettaxila.edu.pk', phone: '0333-5550199', password: 'Guardian@123' },
  { uid: 'a01', role: 'admin', email: 'admin@cuiwah.edu.pk', phone: '0311-5550000', password: 'Admin@123' },
]

// Places around COMSATS Wah Campus / Wah Cantt (approximate coordinates)
export const PLACES = {
  campus: { lat: 33.7463, lng: 72.7867, address: 'COMSATS University, Wah Campus' },
  lalarukh: { lat: 33.7598, lng: 72.7702, address: 'Lalarukh Colony, Wah Cantt' },
  pof: { lat: 33.7712, lng: 72.7311, address: 'POF Hospital, Wah Cantt' },
  gtRoad: { lat: 33.7489, lng: 72.7905, address: 'G.T. Road Bus Stop, Wah' },
  modelTown: { lat: 33.7655, lng: 72.748, address: 'Wah Model Town' },
  newCity: { lat: 33.739, lng: 72.772, address: 'New City Phase II, Wah Cantt' },
  aslamMarket: { lat: 33.776, lng: 72.739, address: 'Aslam Market, Wah Cantt' },
}

// ---------- People ----------
// [uid, name, email, phone, organization, verifiedVia, gender, cnicLast4, role, verified, blocked, monthsAgo]
const PEOPLE = [
  ['u01', 'Ayesha Khan', 'ayesha.khan@cuiwah.edu.pk', '0301-5551201', 'COMSATS Wah', 'email', 'female', '3462', 'user', true, false, 5],
  ['u02', 'Hira Shahid', 'hira.shahid@pofhospital.pk', '0302-5551202', 'POF Hospital', 'phone', 'female', '7718', 'user', true, false, 4],
  ['u03', 'Maryam Tariq', 'maryam.tariq@cuiwah.edu.pk', '0303-5551203', 'COMSATS Wah', 'email', 'female', '5520', 'user', true, false, 4],
  ['u04', 'Zainab Ali', 'zainab.ali@cuiwah.edu.pk', '0304-5551204', 'COMSATS Wah', 'email', 'female', '9134', 'user', true, false, 3],
  ['u05', 'Iqra Javed', 'iqra.javed@cuiwah.edu.pk', '0305-5551205', 'COMSATS Wah', 'email', 'female', '2246', 'user', true, false, 3],
  ['u06', 'Sana Iqbal', 'sana.iqbal@pofhospital.pk', '0306-5551206', 'POF Hospital', 'phone', 'female', '6608', 'user', true, false, 2],
  ['u07', 'Amna Rauf', 'amna.rauf@cuiwah.edu.pk', '0307-5551207', 'COMSATS Wah', 'email', 'female', '1352', 'user', true, false, 2],
  ['u08', 'Mahnoor Aziz', 'mahnoor.aziz@uettaxila.edu.pk', '0308-5551208', 'UET Taxila', 'email', 'female', '4874', 'user', true, false, 1],
  ['u09', 'Rabia Akhtar', 'rabia.akhtar@cuiwah.edu.pk', '0309-5551209', 'COMSATS Wah', 'email', 'female', '8090', 'user', false, false, 0],
  ['u10', 'Ali Raza', 'ali.raza@cuiwah.edu.pk', '0310-5551210', 'COMSATS Wah', 'email', 'male', '4417', 'user', true, false, 5],
  ['u11', 'Hamza Ahmed', 'hamza.ahmed@cuiwah.edu.pk', '0311-5551211', 'COMSATS Wah', 'email', 'male', '2093', 'user', true, false, 4],
  ['u12', 'Usman Tariq', 'usman.tariq@pof.gov.pk', '0312-5551212', 'Pakistan Ordnance Factories', 'phone', 'male', '6651', 'user', true, false, 3],
  ['u13', 'Bilal Hussain', 'bilal.hussain@uettaxila.edu.pk', '0313-5551213', 'UET Taxila', 'email', 'male', '3385', 'user', true, false, 2],
  ['u14', 'Saad Mehmood', 'saad.mehmood@cuiwah.edu.pk', '0314-5551214', 'COMSATS Wah', 'email', 'male', '9027', 'user', false, false, 0],
  ['u15', 'Ahmed Nawaz', 'ahmed.nawaz@cuiwah.edu.pk', '0315-5551215', 'COMSATS Wah', 'email', 'male', '1179', 'user', true, true, 3],
  ['g01', 'Nasreen Khan', 'nasreen.khan@cuiwah.edu.pk', '0300-5550101', 'COMSATS Wah (Faculty)', 'email', 'female', '5126', 'guardian', true, false, 5],
  ['g02', 'Tariq Mehmood', 'tariq.mehmood@uettaxila.edu.pk', '0333-5550199', 'UET Taxila (Staff)', 'phone', 'male', '7731', 'guardian', true, false, 4],
  ['a01', 'Admin Team', 'admin@cuiwah.edu.pk', '0311-5550000', 'Night Owl Team', 'email', 'female', '2468', 'admin', true, false, 6],
]

// Which verified users can be paired (blocked / unverified users never walk)
const WOMEN = ['u01', 'u02', 'u03', 'u04', 'u05', 'u06', 'u07', 'u08']
const MEN = ['u10', 'u11', 'u12', 'u13']

// Common routes [from, to]
const ROUTES = [
  ['campus', 'lalarukh'],
  ['campus', 'gtRoad'],
  ['campus', 'newCity'],
  ['pof', 'modelTown'],
  ['pof', 'aslamMarket'],
  ['campus', 'modelTown'],
  ['gtRoad', 'lalarukh'],
]

// Number of walks on each of the last 14 days (oldest first) — feeds the admin line chart
const WALKS_PER_DAY = [2, 3, 1, 4, 3, 2, 5, 3, 2, 4, 3, 5, 4, 3]

// ---------- Small helpers ----------

// A seeded random generator: the same "random" data every time we reset
function makeRandom(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

// Move a point by up to ~300 m so two walkers don't have identical points
function jitter(place, random, amount = 0.003) {
  return {
    lat: +(place.lat + (random() - 0.5) * amount).toFixed(5),
    lng: +(place.lng + (random() - 0.5) * amount).toFixed(5),
    address: place.address,
  }
}

// A point part-way along a straight line (fraction 0 = start, 1 = destination)
function between(start, end, fraction) {
  return {
    lat: +(start.lat + (end.lat - start.lat) * fraction).toFixed(5),
    lng: +(start.lng + (end.lng - start.lng) * fraction).toFixed(5),
  }
}

// ---------- Build everything ----------
export function buildMockData() {
  const now = Date.now()
  const minutes = (m) => new Date(now + m * 60000).toISOString() // negative = in the past
  const random = makeRandom(20260601)
  const pick = (list) => list[Math.floor(random() * list.length)]

  // ----- users -----
  const users = PEOPLE.map(
    ([uid, name, email, phone, organization, verifiedVia, gender, cnicLast4, role, verified, blocked, monthsAgo]) => ({
      uid,
      name,
      email,
      phone,
      organization,
      verified,
      verifiedVia,
      gender,
      cnicLast4,
      walksCompleted: 0, // counted below from the walk sessions
      createdAt: minutes(-(monthsAgo * 30 + 3) * 24 * 60),
      role,
      blocked,
    }),
  )
  const userById = Object.fromEntries(users.map((u) => [u.uid, u]))

  // ----- contacts (trusted circle) -----
  // ownerUid = the walker; linkedUid = the guardian's website account (null if they have none yet)
  const contacts = [
    { id: 'c01', ownerUid: 'u01', name: 'Nasreen Khan', phone: '0300-5550101', email: 'nasreen.khan@cuiwah.edu.pk', relation: 'Mother', linkedUid: 'g01' },
    { id: 'c02', ownerUid: 'u04', name: 'Nasreen Khan', phone: '0300-5550101', email: 'nasreen.khan@cuiwah.edu.pk', relation: 'Aunt', linkedUid: 'g01' },
    { id: 'c03', ownerUid: 'u02', name: 'Nasreen Khan', phone: '0300-5550101', email: 'nasreen.khan@cuiwah.edu.pk', relation: 'Sister', linkedUid: 'g01' },
    { id: 'c04', ownerUid: 'u03', name: 'Nasreen Khan', phone: '0300-5550101', email: 'nasreen.khan@cuiwah.edu.pk', relation: 'Teacher', linkedUid: 'g01' },
    { id: 'c05', ownerUid: 'u03', name: 'Tariq Mehmood', phone: '0333-5550199', email: 'tariq.mehmood@uettaxila.edu.pk', relation: 'Father', linkedUid: 'g02' },
    { id: 'c06', ownerUid: 'u12', name: 'Tariq Mehmood', phone: '0333-5550199', email: 'tariq.mehmood@uettaxila.edu.pk', relation: 'Father', linkedUid: 'g02' },
    { id: 'c07', ownerUid: 'u01', name: 'Omar Khan', phone: '0321-5550777', email: 'omar.khan@gmail.com', relation: 'Brother', linkedUid: null },
    { id: 'c08', ownerUid: 'u10', name: 'Shazia Raza', phone: '0322-5550888', email: 'shazia.raza@gmail.com', relation: 'Mother', linkedUid: null },
  ]

  const walk_sessions = []
  const walk_requests = []
  const live_tracks = []

  // Adds one session + a walk request per member. Returns the session.
  function addSession({ id, a, b, from, to, departAt, status, completedAt = null, progress = 1 }) {
    const members = {}
    for (const uid of [a, b]) {
      const start = jitter(PLACES[from], random)
      const destination = jitter(PLACES[to], random)
      const done = status === 'completed'
      members[uid] = {
        name: userById[uid].name,
        start,
        destination,
        location: done ? { lat: destination.lat, lng: destination.lng } : between(start, destination, progress),
        arrived: done,
        arrivalDeadline: new Date(new Date(departAt).getTime() + 40 * 60000).toISOString(),
        trackId: null, // set for active walks below
      }
      walk_requests.push({
        id: `wr_${id}_${uid}`,
        uid,
        userName: userById[uid].name,
        gender: userById[uid].gender,
        start,
        destination,
        departAt,
        status: status === 'declined' ? 'cancelled' : status, // a request has no "declined" status
        sessionId: id,
      })
      if (done) userById[uid].walksCompleted += 1
    }
    const session = {
      id,
      participants: [a, b],
      status,
      departAt,
      createdAt: new Date(new Date(departAt).getTime() - 45 * 60000).toISOString(),
      completedAt,
      members,
    }
    walk_sessions.push(session)
    return session
  }

  // ----- past walks: the last 14 days -----
  let counter = 1
  WALKS_PER_DAY.forEach((count, index) => {
    const daysAgo = WALKS_PER_DAY.length - index // 14 … 1
    for (let i = 0; i < count; i++) {
      const pool = random() < 0.72 ? WOMEN : MEN // same-gender pool
      const a = pick(pool)
      let b = pick(pool)
      while (b === a) b = pick(pool)
      const [from, to] = pick(ROUTES)
      const hour = 17 + Math.floor(random() * 5) // 5 pm – 9 pm
      const depart = new Date(now - daysAgo * 86400000)
      depart.setHours(hour, Math.floor(random() * 60), 0, 0)
      const roll = random()
      const status = roll < 0.08 ? 'declined' : roll < 0.16 ? 'cancelled' : 'completed'
      addSession({
        id: `s${String(counter++).padStart(3, '0')}`,
        a,
        b,
        from,
        to,
        departAt: depart.toISOString(),
        status,
        completedAt: status === 'completed' ? new Date(depart.getTime() + (18 + random() * 20) * 60000).toISOString() : null,
      })
    }
  })

  // ----- walks earlier today that already finished -----
  addSession({ id: 's900', a: 'u05', b: 'u07', from: 'campus', to: 'lalarukh', departAt: minutes(-300), status: 'completed', completedAt: minutes(-275) })
  addSession({ id: 's901', a: 'u10', b: 'u11', from: 'campus', to: 'gtRoad', departAt: minutes(-200), status: 'completed', completedAt: minutes(-180) })

  // ----- walks happening right now (these drive the guardian dashboard) -----
  // [sessionId, walker, partner, from, to, minutesAgo, progress, walkerStatus, partnerStatus]
  const ACTIVE = [
    ['s950', 'u01', 'u05', 'campus', 'lalarukh', 14, 0.55, 'walking', 'walking'],
    ['s951', 'u02', 'u06', 'pof', 'modelTown', 40, 1, 'arrived', 'arrived'],
    ['s952', 'u03', 'u07', 'campus', 'gtRoad', 9, 0.6, 'sos', 'walking'],
    ['s953', 'u04', 'u08', 'campus', 'newCity', 55, 0.85, 'overdue', 'arrived'],
    ['s954', 'u12', 'u13', 'pof', 'aslamMarket', 11, 0.45, 'walking', 'walking'],
  ]

  let trackNo = 1
  ACTIVE.forEach(([id, a, b, from, to, minsAgo, progress, statusA, statusB]) => {
    const allArrived = statusA === 'arrived' && statusB === 'arrived'
    const session = addSession({
      id,
      a,
      b,
      from,
      to,
      departAt: minutes(-minsAgo),
      status: allArrived ? 'completed' : 'active',
      completedAt: allArrived ? minutes(-12) : null,
      progress,
    })

    // one live track per walker
    ;[
      [a, b, statusA],
      [b, a, statusB],
    ].forEach(([owner, partner, status]) => {
      const member = session.members[owner]
      const trackId = `t${String(trackNo++).padStart(2, '0')}`
      member.trackId = trackId
      if (status === 'arrived') {
        member.arrived = true
        member.location = { lat: member.destination.lat, lng: member.destination.lng }
      }
      live_tracks.push({
        id: trackId,
        ownerUid: owner,
        ownerName: userById[owner].name,
        ownerPhone: userById[owner].phone,
        partnerName: userById[partner].name,
        sessionId: id,
        status,
        location: member.location,
        destination: member.destination,
        // overdue = the expected time has already passed
        expectedArrivalAt: status === 'overdue' ? minutes(-10) : minutes(Math.round(25 - minsAgo + 12)),
        updatedAt: status === 'arrived' ? minutes(-12) : status === 'overdue' ? minutes(-14) : minutes(-1),
      })
    })
  })

  // ----- alerts -----
  const trackOf = (uid) => live_tracks.find((t) => t.ownerUid === uid)
  const sosTrack = trackOf('u03')
  const overdueTrack = trackOf('u04')
  const alerts = [
    { id: 'al01', type: 'sos', uid: 'u03', name: 'Maryam Tariq', sessionId: 's952', trackId: sosTrack.id, location: sosTrack.location, createdAt: minutes(-4), seen: false },
    { id: 'al02', type: 'overdue', uid: 'u04', name: 'Zainab Ali', sessionId: 's953', trackId: overdueTrack.id, location: overdueTrack.location, createdAt: minutes(-9), seen: false },
  ]
  // older alerts (already handled)
  const OLD_ALERTS = [
    ['sos', 'u01', 2, 'campus'],
    ['overdue', 'u02', 3, 'modelTown'],
    ['overdue', 'u04', 5, 'newCity'],
    ['sos', 'u10', 6, 'gtRoad'],
    ['overdue', 'u03', 8, 'lalarukh'],
    ['sos', 'u06', 10, 'pof'],
    ['overdue', 'u12', 12, 'aslamMarket'],
  ]
  OLD_ALERTS.forEach(([type, uid, daysAgo, place], i) => {
    const session = walk_sessions.find((s) => s.participants.includes(uid) && s.status === 'completed')
    const p = jitter(PLACES[place], random)
    alerts.push({
      id: `al${String(i + 3).padStart(2, '0')}`,
      type,
      uid,
      name: userById[uid].name,
      sessionId: session ? session.id : null,
      trackId: null, // old walks no longer have a live track
      location: { lat: p.lat, lng: p.lng },
      createdAt: minutes(-daysAgo * 24 * 60 - 120),
      seen: true,
    })
  })

  // ----- open walk requests (people still waiting for a match) -----
  ;[
    ['u09', 'campus', 'lalarukh', 35],
    ['u11', 'campus', 'modelTown', 50],
    ['u06', 'pof', 'aslamMarket', 70],
  ].forEach(([uid, from, to, inMinutes], i) => {
    walk_requests.push({
      id: `wr_open_${i + 1}`,
      uid,
      userName: userById[uid].name,
      gender: userById[uid].gender,
      start: jitter(PLACES[from], random),
      destination: jitter(PLACES[to], random),
      departAt: minutes(inMinutes),
      status: 'open',
      sessionId: null,
    })
  })

  // ----- reports (users reporting other users) -----
  const reports = [
    { id: 'r01', reporterUid: 'u05', reportedUid: 'u15', reason: 'Sent rude and threatening messages in chat.', createdAt: minutes(-2 * 1440), status: 'open' },
    { id: 'r02', reporterUid: 'u11', reportedUid: 'u14', reason: 'Profile details look fake; did not turn up at the meeting point.', createdAt: minutes(-3 * 1440), status: 'open' },
    { id: 'r03', reporterUid: 'u07', reportedUid: 'u09', reason: 'Kept changing the meeting point at the last minute.', createdAt: minutes(-6 * 1440), status: 'dismissed' },
    { id: 'r04', reporterUid: 'u02', reportedUid: 'u15', reason: 'Asked for my home address and personal photos.', createdAt: minutes(-9 * 1440), status: 'resolved' },
    { id: 'r05', reporterUid: 'u13', reportedUid: 'u14', reason: 'Shared my phone number in a public group.', createdAt: minutes(-1 * 1440), status: 'open' },
  ]

  return { users, contacts, walk_requests, walk_sessions, live_tracks, alerts, reports }
}
