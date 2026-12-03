// dataService.js — THE ONLY PLACE pages get data from.
//
// Every function calls the Night Owl API (Express + MongoDB Atlas) through api.js.
// Pages never call fetch() or know any URLs — if the backend changes again, only
// this file changes.
import { api } from './api'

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
// { demoMode, phoneLogin, demoAccounts: [{ role, email, phone, password }] (demo guardians only) }
export const getPublicConfig = () => api.get('/config')

// Contact / Feedback form (no login needed)
export const submitFeedback = async ({ name, email, subject, message, rating }) =>
  (await api.post('/feedback', { name, email, subject, message, rating })).feedback

// ===========================================================================
// Demo mode only (development / presentation)
// ===========================================================================

// Put every walk, alert and user back to the demo starting point
export const resetDemoData = () => api.post('/demo/reset')

// Move a walking walker ~60 m towards their destination (the server applies the
// same arrived / overdue rules the phone app will). Returns the updated track.
export const stepDemoTrack = async (trackId) => (await api.post(`/demo/tracks/${trackId}/step`)).track
