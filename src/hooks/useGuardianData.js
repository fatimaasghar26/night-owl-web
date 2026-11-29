// useGuardianData.js — custom hook that loads everything a guardian can see:
//   people   → everyone who added this guardian to their trusted circle,
//              each with their current live track (or null)
//   alerts   → SOS / overdue alerts for those people (newest first)
//   sessions → their walk sessions (newest first), for Walk History
// It refreshes every few seconds so statuses stay "live", and returns reload()
// so a page can refresh right after it changes something.
import { useState, useEffect, useCallback } from 'react'
import { getContactsLinkedTo, getUsers, getLiveTracks, getAlerts, getWalkSessions } from '../services/dataService'

const REFRESH_MS = 5000
const newestFirst = (field) => (a, b) => new Date(b[field]) - new Date(a[field])

export function useGuardianData(guardianUid) {
  const [state, setState] = useState({ loading: true, error: '', people: [], alerts: [], sessions: [] })

  const reload = useCallback(async () => {
    try {
      // Load the collections at the same time (in parallel)
      const [contacts, users, tracks, alerts, sessions] = await Promise.all([
        getContactsLinkedTo(guardianUid),
        getUsers(),
        getLiveTracks(),
        getAlerts(),
        getWalkSessions(),
      ])

      const people = contacts.map((contact) => {
        const walker = users.find((u) => u.uid === contact.ownerUid)
        // their most recent live track, if any
        const track = tracks.filter((t) => t.ownerUid === contact.ownerUid).sort(newestFirst('updatedAt'))[0] || null
        return {
          uid: contact.ownerUid,
          name: walker?.name || 'Unknown user',
          phone: walker?.phone || '',
          gender: walker?.gender,
          relation: contact.relation, // what the walker calls this guardian, e.g. "Mother"
          track,
        }
      })

      const uids = new Set(people.map((p) => p.uid))
      setState({
        loading: false,
        error: '',
        people,
        alerts: alerts.filter((a) => uids.has(a.uid)).sort(newestFirst('createdAt')),
        sessions: sessions
          .filter((s) => s.participants.some((uid) => uids.has(uid)))
          .sort(newestFirst('departAt')),
      })
    } catch {
      setState((prev) => ({ ...prev, loading: false, error: 'Could not load your dashboard. Please refresh the page.' }))
    }
  }, [guardianUid])

  useEffect(() => {
    // reload() is async: it only sets state after the data arrives, so this is safe
    // oxlint-disable-next-line react/set-state-in-effect
    reload() // first load
    const timer = setInterval(reload, REFRESH_MS) // then keep it fresh
    return () => clearInterval(timer) // stop when the user leaves the dashboard
  }, [reload])

  return { ...state, reload }
}
