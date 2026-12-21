// useAsyncData.js — custom hook for "load something from the service layer".
//   const { data, loading, error, reload } = useAsyncData(loadUsers)
// `loader` must be an async function defined OUTSIDE the component (so it doesn't
// change on every render). Call reload() after you change data.
import { useState, useEffect, useCallback } from 'react'

export function useAsyncData(loader) {
  const [state, setState] = useState({ data: null, loading: true, error: '' })

  const reload = useCallback(async () => {
    try {
      const data = await loader()
      setState({ data, loading: false, error: '' })
    } catch (err) {
      // Show the server's message (e.g. "Can't reach the Night Owl server…")
      setState((prev) => ({ ...prev, loading: false, error: err.message || 'Could not load data. Please refresh the page.' }))
    }
  }, [loader])

  useEffect(() => {
    // reload() is async: it only sets state after the data arrives
    // oxlint-disable-next-line react/set-state-in-effect
    reload()
  }, [reload])

  return { ...state, reload }
}
