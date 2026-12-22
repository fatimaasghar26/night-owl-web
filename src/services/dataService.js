// dataService.js — THE ONLY PLACE pages get data from.
//
// Every function calls the Night Owl API (Express + MongoDB Atlas) through api.js.
// Pages never call fetch() or know any URLs — if the backend changes again, only
// this file changes.
import { api } from './api'

// ===========================================================================
// Walker (role "user") — my trusted circle and my walk
// ===========================================================================

export const getMyContacts = async () => (await api.get('/walker/contacts')).contacts
export const addContact = async (contact) => (await api.post('/walker/contacts', contact)).contact
export const updateContact = async (id, contact) => (await api.patch(`/walker/contacts/${id}`, contact)).contact
export const removeContact = (id) => api.delete(`/walker/contacts/${id}`)

// {} = nothing planned
// { request, candidates, incoming } = looking for a partner (candidates ranked best first)
// { session, myTrack, partner, start } = walking
export const getMyWalk = () => api.get('/walker/walk')
export const planWalk = (walk) => api.post('/walker/walk', walk)

// Walk requests between walkers. Each returns the new walk state (like getMyWalk);
// sendWalkRequest also returns result: 'sent' | 'alreadySent' | 'matched'
export const sendWalkRequest = (requestId) => api.post('/walker/walk/proposals', { requestId })
export const acceptWalkRequest = (sessionId) => api.post(`/walker/walk/proposals/${sessionId}/accept`)
export const declineWalkRequest = (sessionId) => api.post(`/walker/walk/proposals/${sessionId}/decline`)
export const withdrawWalkRequest = (sessionId) => api.post(`/walker/walk/proposals/${sessionId}/withdraw`)

// Chat with my walking partner (after = only messages newer than this time)
export const getMessages = async (sessionId, after) =>
  (await api.get(`/chat/${sessionId}/messages${after ? `?after=${encodeURIComponent(after)}` : ''}`)).messages
export const sendMessage = async (sessionId, text) => (await api.post(`/chat/${sessionId}/messages`, { text })).message
export const shareLocation = (lat, lng) => api.post('/walker/walk/location', { lat, lng })
// lat/lng (optional) = a fresh GPS reading taken when SOS was pressed
export const pressSos = (lat, lng) => api.post('/walker/walk/sos', typeof lat === 'number' ? { lat, lng } : {})
export const markArrived = () => api.post('/walker/walk/arrived')
export const cancelWalk = () => api.post('/walker/walk/cancel')

// ===========================================================================
// Guardian (family / trusted contacts) — the server only returns MY walkers
// ===========================================================================

// { people: [{ uid, name, phone, gender, relation, track }], alerts, sessions }
export const getGuardianOverview = () => api.get('/guardian/overview')

// { track, start } — one live walk + where it began
export const getGuardianTrack = (trackId) => api.get(`/guardian/tracks/${trackId}`)

// "I've spoken to them — they're safe" (SOS / overdue only)
export const markTrackSafe = async (trackId) => (await api.post(`/guardian/tracks/${trackId}/safe`)).track

export const markAlertSeen = async (alertId) => (await api.post(`/guardian/alerts/${alertId}/seen`)).alert
export const markAllAlertsSeen = () => api.post('/guardian/alerts/seen-all')

// ===========================================================================
// Admin
// ===========================================================================

// { kpis, perDay: [{ label, count }], gender: { female, male }, areas: [[name, count]] }
// Calculated inside MongoDB (aggregation pipelines), not in the browser
export const getAdminStats = () => api.get('/admin/stats')

// ---------- users ----------
export const getUsers = async () => (await api.get('/admin/users')).users
export const createUser = async (user) => (await api.post('/admin/users', user)).user
export const updateUser = async (uid, changes) => (await api.patch(`/admin/users/${uid}`, changes)).user
export const deleteUser = (uid) => api.delete(`/admin/users/${uid}`)

// ---------- other lists ----------
export const getContacts = async () => (await api.get('/admin/contacts')).contacts
export const getLiveTracks = async () => (await api.get('/admin/live-tracks')).tracks
export const getFeedback = async () => (await api.get('/admin/feedback')).feedback

// ---------- reports ----------
export const getReports = async () => (await api.get('/admin/reports')).reports
export const updateReport = async (id, changes) => (await api.patch(`/admin/reports/${id}`, changes)).report

// ---------- SOS log ----------
export const getAlerts = async () => (await api.get('/admin/alerts')).alerts
export const updateAlert = async (id, changes) => (await api.patch(`/admin/alerts/${id}`, changes)).alert

// ===========================================================================
// Public
// ===========================================================================

// Which optional features this server has on:
// { demoMode, phoneLogin, demoAccounts: [{ role, email }] (demo mode only; never a password) }
export const getPublicConfig = () => api.get('/config')

// Real totals for the home page strip: { walksCompleted, members, organizations }
export const getPublicStats = () => api.get('/stats')

// Contact / Feedback form (no login needed)
export const submitFeedback = async ({ name, email, subject, message, rating }) =>
  (await api.post('/feedback', { name, email, subject, message, rating })).feedback

// ===========================================================================
// Demo mode only (development / presentation)
// ===========================================================================

// Put every walk, alert and user back to the demo starting point
export const resetDemoData = () => api.post('/demo/reset')
export const clearAllData = () => api.post('/demo/clear') // deletes everything except admins

