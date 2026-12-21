// authService.js — login, registration and "my account", using the Night Owl API.
//
// The AuthProvider and pages call these functions; they never call fetch() themselves.
// (Before MERN Step 5 these functions used localStorage. Their names and results
//  stayed the same, which is why the pages barely had to change.)
import { api, setToken, clearToken, getToken } from './api'
import { loadData, saveData } from './storage'

// Where each role lands after logging in ("user" = walker)
export function dashboardPath(role) {
  if (role === 'admin') return '/admin'
  if (role === 'guardian') return '/guardian'
  return '/walk'
}

// Friendly names for the roles stored in the database
export const ROLE_NAMES = { user: 'Walker', guardian: 'Guardian', admin: 'Admin' }

// Every login-type route answers { token, user }: keep the token, return the user
function keepSession({ token, user }) {
  setToken(token)
  return user
}

// ---------- Email + password ----------
export async function loginWithEmail(email, password, role) {
  return keepSession(await api.post('/auth/login', { email, password, role }))
}

// ---------- Phone + OTP ----------
// Returns the code only in demo mode (no SMS service yet); otherwise null.
export async function requestOtp(phone, role) {
  const { demoCode } = await api.post('/auth/otp/request', { phone, role })
  return demoCode || null
}

export async function verifyOtp(phone, code, role) {
  return keepSession(await api.post('/auth/otp/verify', { phone, code, role }))
}

// ---------- Register (Walker or Guardian; starts unverified) ----------
// Returns { user, emailSent } — emailSent = false if the verification email couldn't go out
export async function register({ name, email, password, cnic, genderConfirmed, role }) {
  const data = await api.post('/auth/register', { name, email, password, cnic, genderConfirmed, role })
  return { user: keepSession(data), emailSent: data.emailSent }
}

// ---------- Email verification ----------
// The link in the email opens /verify-email?token=… → this marks the account verified
export async function verifyEmail(token) {
  const { user } = await api.post('/auth/verify-email', { token })
  return user
}

// Logged in but not verified yet → email a new link. Returns { message, emailSent }
export const resendVerification = () => api.post('/auth/verify-email/resend')

// ---------- Session ----------
// On page load: if we have a token, ask the server who we are
export async function getCurrentUser() {
  if (!getToken()) return null
  try {
    const { user } = await api.get('/auth/me')
    return user
  } catch {
    clearToken() // expired / invalid token, or account gone
    return null
  }
}

export function logout() {
  api.post('/auth/logout').catch(() => {}) // tokens are stateless; the server just says OK
  clearToken()
}

// ---------- My profile ----------
export async function updateProfile(uid, { name, phone, organization }) {
  const { user } = await api.patch('/auth/me', { name, phone, organization })
  return user
}

export async function updateSettings(uid, settings) {
  const { user } = await api.patch('/auth/me/settings', settings)
  return user
}

export async function changePassword(uid, currentPassword, newPassword) {
  const { token } = await api.patch('/auth/password', { currentPassword, newPassword })
  setToken(token) // the old token stops working after a password change
}

export async function deleteAccount(uid, password) {
  await api.delete('/auth/me', { password })
  clearToken()
  saveData(FLASH_KEY, 'Your account has been deleted. We are sorry to see you go.')
}

// ---------- One-time message for the next page (e.g. "account deleted") ----------
const FLASH_KEY = 'flash'
export const peekFlashMessage = () => loadData(FLASH_KEY, '')
export const clearFlashMessage = () => saveData(FLASH_KEY, '')
