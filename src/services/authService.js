// authService.js — mock login, OTP and registration.
//
// Later: Firebase Authentication replaces this file —
//   loginWithEmail → signInWithEmailAndPassword()
//   requestOtp / verifyOtp → signInWithPhoneNumber() + confirmationResult.confirm()
//   register → createUserWithEmailAndPassword() + save the profile in "users"
// The AuthContext and pages call the same function names, so they won't change.

import { loadData, saveData } from './storage'
import {
  getAuthAccounts,
  addAuthAccount,
  getUserById,
  createUser,
  linkContactsByEmail,
  hashPassword,
} from './dataService'
import { genderFromCnic } from '../utils/validation'

const SESSION_KEY = 'session' // stores the uid of the logged-in user

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Where each role lands after logging in
export function dashboardPath(role) {
  return role === 'admin' ? '/admin' : '/guardian'
}

// Shared checks after we've found the account
async function finishLogin(account, role) {
  const user = await getUserById(account.uid)
  if (!user) throw new Error('This account no longer exists.')
  if (user.blocked) throw new Error('This account has been blocked. Please contact the Night Owl team.')
  if (user.role !== role) {
    throw new Error(`This account is not registered as ${role === 'admin' ? 'an Admin' : 'a Guardian'}.`)
  }
  saveData(SESSION_KEY, user.uid)
  return user
}

// ---------- Email + password ----------
export async function loginWithEmail(email, password, role) {
  await wait(400)
  const accounts = await getAuthAccounts()
  const account = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase())
  // Same message for wrong email or wrong password, so attackers can't tell which emails exist
  if (!account || account.passwordHash !== (await hashPassword(password))) {
    throw new Error('Incorrect email or password.')
  }
  return finishLogin(account, role)
}

// ---------- Phone + OTP ----------
// No SMS in a mock: we return the code so the page can show it as a "demo" message.
let pendingOtp = null // { phone, code, expiresAt }

export async function requestOtp(phone, role) {
  await wait(500)
  const accounts = await getAuthAccounts()
  const account = accounts.find((a) => a.phone === phone)
  if (!account) throw new Error('No account is registered with this phone number.')
  const user = await getUserById(account.uid)
  if (user && user.role !== role) {
    throw new Error(`This number is not registered as ${role === 'admin' ? 'an Admin' : 'a Guardian'}.`)
  }
  const code = String(Math.floor(100000 + Math.random() * 900000)) // 6 digits
  pendingOtp = { phone, code, expiresAt: Date.now() + 5 * 60000 } // valid for 5 minutes
  return code
}

export async function verifyOtp(phone, code, role) {
  await wait(400)
  if (!pendingOtp || pendingOtp.phone !== phone) throw new Error('Please request a new code.')
  if (Date.now() > pendingOtp.expiresAt) throw new Error('This code has expired. Please request a new one.')
  if (pendingOtp.code !== code) throw new Error('Incorrect code. Please check and try again.')
  pendingOtp = null
  const accounts = await getAuthAccounts()
  return finishLogin(accounts.find((a) => a.phone === phone), role)
}

// ---------- Register (creates a Guardian account) ----------
export async function register({ name, email, password, cnic }) {
  await wait(500)
  const cleanEmail = email.trim().toLowerCase()
  const accounts = await getAuthAccounts()
  if (accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
    throw new Error('An account with this email already exists. Please log in instead.')
  }

  const digits = cnic.replace(/\D/g, '')
  const user = await createUser({
    name: name.trim(),
    email: cleanEmail,
    phone: '',
    organization: cleanEmail.split('@')[1], // e.g. "cuiwah.edu.pk"
    verified: true, // the .edu.pk email counts as verified in this mock
    verifiedVia: 'email',
    gender: genderFromCnic(digits),
    cnicLast4: digits.slice(-4), // PRIVACY: only the last 4 digits are ever stored
    walksCompleted: 0,
    createdAt: new Date().toISOString(),
    role: 'guardian',
    blocked: false,
  })

  await addAuthAccount({ uid: user.uid, email: cleanEmail, phone: '', passwordHash: await hashPassword(password) })
  // If a walker already added this email to their trusted circle, connect them now
  await linkContactsByEmail(cleanEmail, user.uid)

  saveData(SESSION_KEY, user.uid)
  return user
}

// ---------- Session ----------
export async function getCurrentUser() {
  const uid = loadData(SESSION_KEY, null)
  if (!uid) return null
  const user = await getUserById(uid)
  return user && !user.blocked ? user : null
}

export function logout() {
  saveData(SESSION_KEY, null)
}
