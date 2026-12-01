// useGuardianData.js — custom hook that loads everything a guardian can see:
//   people   → everyone who added this guardian to their trusted circle,
//              each with their current live track (or null)
//   alerts   → SOS / overdue alerts for those people (newest first)
//   sessions → their walk sessions (newest first), for Walk History
// The server does the filtering (GET /api/guardian/overview), so a guardian never
// even receives data about walkers who didn't add them.
// It refreshes every few seconds so statuses stay "live", and returns reload()
// so a page can refresh right after it changes something.
import { useState, useEffect, useCallback } from 'react'
import { getGuardianOverview } from '../services/dataService'

const REFRESH_MS = 5000

export function useGuardianData(guardianUid) {
  const [state, setState] = useState({ loading: true, error: '', people: [], alerts: [], sessions: [] })

  const reload = useCallback(async () => {
    try {
      const { people, alerts, sessions } = await getGuardianOverview()
      setState({ loading: false, error: '', people, alerts, sessions })
    } catch (err) {
      setState((prev) => ({ ...prev, loading: false, error: err.message || 'Could not load your dashboard.' }))
    }
    // guardianUid: reload when a different guardian logs in
  }, [guardianUid]) // oxlint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // reload() is async: it only sets state after the data arrives, so this is safe
    // oxlint-disable-next-line react/set-state-in-effect
    reload() // first load
    const timer = setInterval(reload, REFRESH_MS) // then keep it fresh
    return () => clearInterval(timer) // stop when the user leaves the dashboard
  }, [reload])

  return { ...state, reload }
}
