// api.js — the ONE place the website talks to the Night Owl API (Express + MongoDB).
//
//   const { users } = await api.get('/admin/users')
//   const { user } = await api.patch('/auth/me', { name: 'Ayesha' })
//
// It does three jobs for every request:
//   1. Adds the login token:  Authorization: Bearer <token>
//   2. Sends / reads JSON
//   3. Turns error responses into an ApiError with .status, .message and .fields
//      (fields = one message per form input, e.g. { phone: 'Use the format …' })
import { loadData, saveData } from './storage'

// Where the API lives:
//  - development: "" → requests go to /api/... and Vite forwards them to localhost:5050
//  - production (Vercel): set VITE_API_URL to the deployed API, e.g. https://night-owl-api.onrender.com
const BASE_URL = `${import.meta.env.VITE_API_URL || ''}/api`

const TOKEN_KEY = 'token'

// ---------- Login token (kept in localStorage so a refresh keeps you logged in) ----------
export const getToken = () => loadData(TOKEN_KEY, null)
export const setToken = (token) => saveData(TOKEN_KEY, token)
export const clearToken = () => saveData(TOKEN_KEY, null)

export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

async function request(method, path, body) {
  const token = getToken()
  let response
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    // No internet, or the API server isn't running
    throw new ApiError(0, "Can't reach the Night Owl server. Check your connection and try again.")
  }

  // 204 No Content (e.g. after a delete) has no body
  const data = response.status === 204 ? null : await response.json().catch(() => null)

  if (!response.ok) {
    // The token is missing, expired or for a deleted account → log the user out everywhere
    if (response.status === 401 && token) {
      clearToken()
      window.dispatchEvent(new Event('nightowl:logged-out'))
    }
    throw new ApiError(response.status, data?.message || `Request failed (${response.status}).`, data?.fields)
  }
  return data
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body = {}) => request('POST', path, body),
  patch: (path, body = {}) => request('PATCH', path, body),
  delete: (path, body) => request('DELETE', path, body),
}
