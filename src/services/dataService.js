// dataService.js — THE ONLY PLACE pages get data from.
//
// Today it reads/writes localStorage (filled from mockData.js on first visit).
// Later, each function body can be swapped for a Firebase call
// (e.g. getDocs(collection(db, 'users'))) and no page or component has to change,
// because every function already returns a Promise — just like Firebase.

import { loadData, saveData, makeId } from './storage'
import { buildMockData, DEMO_ACCOUNTS, SEED_VERSION } from '../data/mockData'

// The collections, named exactly like the Firebase database
export const COLLECTIONS = ['users', 'contacts', 'walk_requests', 'walk_sessions', 'live_tracks', 'alerts', 'reports']

// "users" is keyed by uid; every other collection by id
const keyOf = (collection) => (collection === 'users' ? 'uid' : 'id')

// Pretend network delay so loading spinners are visible (like a real server)
const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms))

// ---------- Password hashing (Firebase Auth will do this for us later) ----------
export async function hashPassword(password) {
  // crypto.subtle works on https and on localhost
  if (window.crypto?.subtle) {
    const bytes = new TextEncoder().encode(`nightowl:${password}`)
    const digest = await window.crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }
  return `plain:${password}` // fallback for plain-http demos only
}

// ---------- Seeding ----------
// Fill localStorage with the mock data (first visit, or after "Reset demo data")
export async function resetDemoData() {
  const data = buildMockData()
  COLLECTIONS.forEach((name) => saveData(name, data[name]))

  // website login accounts: { uid, email, phone, passwordHash }
  const accounts = await Promise.all(
    DEMO_ACCOUNTS.map(async (a) => ({
      uid: a.uid,
      email: a.email,
      phone: a.phone,
      passwordHash: await hashPassword(a.password),
    })),
  )
  saveData('auth_accounts', accounts)
  saveData('seed_version', SEED_VERSION)
}

// Run the seed only once, even if many functions call ready() at the same time
let readyPromise = null
export function ready() {
  if (!readyPromise) {
    readyPromise = loadData('seed_version', null) === SEED_VERSION ? Promise.resolve() : resetDemoData()
  }
  return readyPromise
}

// ---------- Generic helpers (used by the named functions below) ----------
async function list(collection, filterFn) {
  await ready()
  await delay()
  const items = loadData(collection, [])
  return filterFn ? items.filter(filterFn) : items
}

async function getOne(collection, id) {
  const items = await list(collection)
  return items.find((item) => item[keyOf(collection)] === id) || null
}

async function insert(collection, item) {
  await ready()
  await delay()
  const key = keyOf(collection)
  const record = { ...item, [key]: item[key] || makeId(collection.slice(0, 2)) }
  saveData(collection, [record, ...loadData(collection, [])])
  return record
}

async function update(collection, id, changes) {
  await ready()
  await delay(150)
  const key = keyOf(collection)
  let updated = null
  const items = loadData(collection, []).map((item) => {
    if (item[key] !== id) return item
    updated = { ...item, ...changes }
    return updated
  })
  saveData(collection, items)
  return updated
}

async function remove(collection, id) {
  await ready()
  await delay()
  const key = keyOf(collection)
  saveData(
    collection,
    loadData(collection, []).filter((item) => item[key] !== id),
  )
  return true
}

// ---------- users ----------
export const getUsers = () => list('users')
export const getUserById = (uid) => getOne('users', uid)
export const createUser = (user) => insert('users', user)
export const updateUser = (uid, changes) => update('users', uid, changes)
export const deleteUser = (uid) => remove('users', uid)

// ---------- contacts (trusted circle) ----------
export const getContacts = () => list('contacts')
// People who added this guardian to their trusted circle
export const getContactsLinkedTo = (guardianUid) => list('contacts', (c) => c.linkedUid === guardianUid)
// When a guardian registers, connect any trusted-circle entries that used their email
export async function linkContactsByEmail(email, guardianUid) {
  await ready()
  const items = loadData('contacts', []).map((c) =>
    c.email?.toLowerCase() === email.toLowerCase() && !c.linkedUid ? { ...c, linkedUid: guardianUid } : c,
  )
  saveData('contacts', items)
}

// ---------- walk requests & sessions ----------
export const getWalkRequests = () => list('walk_requests')
export const getWalkSessions = () => list('walk_sessions')
export const getWalkSessionById = (id) => getOne('walk_sessions', id)
// Update one walker inside a session, e.g. { arrived: true, location }
export async function updateWalkSessionMember(sessionId, uid, changes) {
  const session = await getWalkSessionById(sessionId)
  if (!session) return null
  const members = { ...session.members, [uid]: { ...session.members[uid], ...changes } }
  return update('walk_sessions', sessionId, { members })
}

// ---------- live tracks ----------
export const getLiveTracks = () => list('live_tracks')
export const getLiveTrackById = (id) => getOne('live_tracks', id)
export const updateLiveTrack = (id, changes) => update('live_tracks', id, changes)

// ---------- alerts ----------
export const getAlerts = () => list('alerts')
export const updateAlert = (id, changes) => update('alerts', id, changes)
export const createAlert = (alert) => insert('alerts', alert)

// ---------- reports ----------
export const getReports = () => list('reports')
export const updateReport = (id, changes) => update('reports', id, changes)

// ---------- auth accounts (used only by authService.js) ----------
export async function getAuthAccounts() {
  await ready()
  return loadData('auth_accounts', [])
}
export async function addAuthAccount(account) {
  await ready()
  saveData('auth_accounts', [...loadData('auth_accounts', []), account])
}
