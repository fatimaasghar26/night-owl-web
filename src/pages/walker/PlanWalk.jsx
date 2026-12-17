// PlanWalk.jsx — the form to plan a walk: from where, to where, and when.
// Places are picked from a list of known spots in Wah Cantt, or "My current location"
// (the browser asks the user for permission first).
// After sending, the page shows a ranked list of possible partners (same gender,
// start ≤ 1 km, destination ≤ 1.5 km, leaving within 30 minutes) — see Matches.jsx.
import { useState } from 'react'
import { Alert, Spinner } from 'react-bootstrap'
import { PLACES } from '../../data/mockData'
import { planWalk } from '../../services/dataService'

const HERE = 'here' // the "My current location" option

// <input type="datetime-local"> wants local time like "2026-12-10T21:30"
function toLocalInput(date) {
  return new Date(date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

// Ask the browser for the current GPS position
function currentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Your browser cannot share its location.'))
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, address: 'My location' }),
      () => reject(new Error('Please allow location access, or choose a place from the list.')),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  })
}

function PlanWalk({ onPlanned }) {
  const [from, setFrom] = useState('campus')
  const [to, setTo] = useState('lalarukh')
  const [when, setWhen] = useState(() => toLocalInput(new Date(Date.now() + 10 * 60000)))
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (from === to) return setError('Your start and destination must be different places.')
    setSending(true)
    try {
      const start = from === HERE ? await currentPosition() : PLACES[from]
      const state = await planWalk({ start, destination: PLACES[to], departAt: new Date(when).toISOString() })
      onPlanned(state) // tell the parent page what the server said (now looking for a partner)
    } catch (err) {
      setError(err.fields ? Object.values(err.fields).filter(Boolean).join(' ') : err.message)
      setSending(false)
    }
  }

  const placeOptions = Object.entries(PLACES).map(([key, place]) => (
    <option key={key} value={key}>{place.address}</option>
  ))

  return (
    <section className="card shadow-sm" aria-labelledby="plan-title">
      <div className="card-body">
        <h2 id="plan-title" className="h5">Plan a walk</h2>
        <p className="small text-muted-owl">We'll match you with someone of the same gender going the same way.</p>
        {error && <Alert variant="danger" role="alert">{error}</Alert>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="walk-from" className="form-label">From</label>
            <select id="walk-from" className="form-select" value={from} onChange={(e) => setFrom(e.target.value)}>
              <option value={HERE}>My current location</option>
              {placeOptions}
            </select>
          </div>
          <div className="mb-3">
            <label htmlFor="walk-to" className="form-label">To</label>
            <select id="walk-to" className="form-select" value={to} onChange={(e) => setTo(e.target.value)}>
              {placeOptions}
            </select>
          </div>
          <div className="mb-3">
            <label htmlFor="walk-when" className="form-label">Leaving at</label>
            <input
              id="walk-when"
              type="datetime-local"
              className="form-control"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary w-100" disabled={sending}>
            {sending && <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />}
            Find a walking partner
          </button>
        </form>
      </div>
    </section>
  )
}

export default PlanWalk
