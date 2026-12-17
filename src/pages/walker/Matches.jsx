// Matches.jsx — "looking for a partner": my posted walk + a RANKED list of people going
// the same way (same rules and score as the mobile app's matches screen).
//
// For each person:
//   none        → "Send request"
//   sentByMe    → "Request sent" + Withdraw
//   sentByThem  → they asked me → Accept / Decline (shown first)
// If two people send each other a request, the server matches them straight away.
// The parent page reloads every 5 s, so new people and answers appear by themselves.
import { useState } from 'react'
import { Alert } from 'react-bootstrap'
import Icon from '../../components/Icon'
import EmptyState from '../../components/EmptyState'
import { sendWalkRequest, acceptWalkRequest, declineWalkRequest, withdrawWalkRequest } from '../../services/dataService'
import { formatDateTime, formatTime } from '../../utils/format'

const metres = (m) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`)

function Matches({ walk, onChange, onNotice, onCancel, busy: parentBusy }) {
  const { request, candidates = [] } = walk
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  // Their requests first, then by score (the server already sorted by score)
  const sorted = [...candidates].sort((a, b) => (b.state === 'sentByThem') - (a.state === 'sentByThem'))

  async function act(candidate, action) {
    setBusyId(candidate.requestId)
    setError('')
    try {
      let state
      if (action === 'send') {
        state = await sendWalkRequest(candidate.requestId)
        if (state.result === 'matched') onNotice(`${candidate.name} had already asked you — you're walking together now!`)
        else if (state.result === 'sent') onNotice(`Request sent to ${candidate.name}. We'll show it here when they answer.`)
      } else if (action === 'accept') {
        state = await acceptWalkRequest(candidate.sessionId)
        onNotice(`You're walking with ${candidate.name}. Stay safe!`)
      } else if (action === 'decline') {
        state = await declineWalkRequest(candidate.sessionId)
      } else {
        state = await withdrawWalkRequest(candidate.sessionId)
      }
      const walkState = { ...state }
      delete walkState.result // only the walk state goes back to the page
      onChange(walkState)
    } catch (err) {
      setError(err.message)
    }
    setBusyId(null)
  }

  return (
    <section className="card shadow-sm" aria-labelledby="matches-title">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
          <div>
            <h2 id="matches-title" className="h5 mb-1">Find a walking partner</h2>
            <p className="small mb-0">
              {request.start.address} <span aria-hidden="true">→</span>
              <span className="visually-hidden"> to </span> {request.destination.address}
            </p>
            <p className="small text-muted-owl mb-0">Leaving {formatDateTime(request.departAt)}. This list updates by itself.</p>
          </div>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={onCancel} disabled={parentBusy}>
            Cancel this walk
          </button>
        </div>

        {error && (
          <Alert variant="danger" dismissible onClose={() => setError('')} role="alert">
            {error}
          </Alert>
        )}

        {sorted.length === 0 ? (
          <EmptyState icon="users" title="No one on your route yet">
            <p className="mb-0">
              We look for people of the same gender starting within 1 km, going within 1.5 km of your destination,
              and leaving within 30 minutes of you. Keep this page open — new people appear here automatically.
            </p>
          </EmptyState>
        ) : (
          <ul className="list-unstyled d-grid gap-2 mb-0" aria-live="polite">
            {sorted.map((c) => {
              const busy = busyId === c.requestId || parentBusy
              return (
                <li key={c.requestId} className={`match-card ${c.state === 'sentByThem' ? 'match-card-incoming' : ''}`}>
                  <div className="d-flex gap-3 align-items-start">
                    <div className="match-score" aria-label={`Match score ${c.score} out of 100`}>
                      {c.score}
                      <small aria-hidden="true">match</small>
                    </div>
                    <div className="flex-grow-1">
                      <h3 className="h6 mb-1">
                        {c.name}
                        {c.state === 'sentByThem' && <span className="badge bg-primary ms-2">Wants to walk with you</span>}
                      </h3>
                      <p className="small mb-2">
                        <Icon name="mapPin" size={14} /> Starts {metres(c.startDistance)} from you · going to{' '}
                        {c.destinationAddress} ({metres(c.destinationDistance)} from yours)
                        <br />
                        <Icon name="clock" size={14} /> Leaves {formatTime(c.departAt)}
                        {c.minutesApart > 0 ? ` · ${c.minutesApart} min apart` : ' · same time'}
                      </p>
                      <div className="d-flex flex-wrap gap-2">
                        {c.state === 'none' && (
                          <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={() => act(c, 'send')}>
                            Send walk request
                          </button>
                        )}
                        {c.state === 'sentByMe' && (
                          <>
                            <span className="small text-muted-owl align-self-center">Request sent — waiting for an answer</span>
                            <button type="button" className="btn btn-sm btn-outline-primary" disabled={busy} onClick={() => act(c, 'withdraw')}>
                              Withdraw
                            </button>
                          </>
                        )}
                        {c.state === 'sentByThem' && (
                          <>
                            <button type="button" className="btn btn-sm btn-success" disabled={busy} onClick={() => act(c, 'accept')}>
                              Accept
                            </button>
                            <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => act(c, 'decline')}>
                              Decline
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

export default Matches
