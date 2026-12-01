// Alerts.jsx — every SOS and overdue alert for the people I follow.
// Filters: type, new/seen, and a name search. Each alert can be marked as seen.
import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Alert } from 'react-bootstrap'
import { markAlertSeen, markAllAlertsSeen } from '../../services/dataService'
import Loading from '../../components/Loading'
import EmptyState from '../../components/EmptyState'
import StatusBadge from '../../components/StatusBadge'
import { formatDateTime, timeAgo, osmLink } from '../../utils/format'

function Alerts() {
  const { loading, alerts, people, reload } = useOutletContext()
  const [type, setType] = useState('all')
  const [seenFilter, setSeenFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState(null) // which row is saving
  const [error, setError] = useState('')

  if (loading) return <Loading message="Loading alerts…" />

  // Apply the three filters
  const visible = alerts.filter(
    (a) =>
      (type === 'all' || a.type === type) &&
      (seenFilter === 'all' || (seenFilter === 'new' ? !a.seen : a.seen)) &&
      a.name.toLowerCase().includes(search.trim().toLowerCase()),
  )
  const unseen = alerts.filter((a) => !a.seen)

  // A live track still exists for recent alerts → we can link to the map
  const trackIds = new Set(people.map((p) => p.track?.id).filter(Boolean))

  async function markSeen(alert) {
    setBusyId(alert.id)
    try {
      await markAlertSeen(alert.id)
      await reload()
    } catch (err) {
      setError(err.message)
    }
    setBusyId(null)
  }

  // One request — the server marks all of MY walkers' alerts as seen
  async function markAllSeen() {
    setBusyId('all')
    try {
      await markAllAlertsSeen()
      await reload()
    } catch (err) {
      setError(err.message)
    }
    setBusyId(null)
  }

  return (
    <section aria-labelledby="alerts-title">
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 id="alerts-title" className="h4 mb-0">
          Alerts <span className="text-muted-owl fs-6">({unseen.length} new)</span>
        </h2>
        <button
          type="button"
          className="btn btn-outline-primary btn-sm"
          onClick={markAllSeen}
          disabled={unseen.length === 0 || busyId === 'all'}
        >
          Mark all as seen
        </button>
      </div>

      {/* ---------- Filters ---------- */}
      <div className="owl-card filter-bar mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-12 col-md-5">
            <label htmlFor="alert-search" className="form-label small mb-1">Search by name</label>
            <input
              id="alert-search"
              type="search"
              className="form-control"
              placeholder="e.g. Maryam"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-6 col-md-3">
            <label htmlFor="alert-type" className="form-label small mb-1">Type</label>
            <select id="alert-type" className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="all">All types</option>
              <option value="sos">SOS</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
          <div className="col-6 col-md-4">
            <label htmlFor="alert-seen" className="form-label small mb-1">Status</label>
            <select id="alert-seen" className="form-select" value={seenFilter} onChange={(e) => setSeenFilter(e.target.value)}>
              <option value="all">New and seen</option>
              <option value="new">New only</option>
              <option value="seen">Seen only</option>
            </select>
          </div>
        </div>
      </div>

      {/* ---------- Table ---------- */}
      {visible.length === 0 ? (
        <EmptyState icon="check" title={alerts.length ? 'No alerts match your filters' : 'No alerts — all good!'} />
      ) : (
        <div className="owl-card p-0 overflow-hidden">
          <div className="table-responsive" tabIndex={0} role="region" aria-label="Scrollable table">
            <table className="table owl-table align-middle mb-0">
              <caption className="visually-hidden">SOS and overdue alerts, newest first</caption>
              <thead>
                <tr>
                  <th scope="col">Type</th>
                  <th scope="col">Person</th>
                  <th scope="col">Time</th>
                  <th scope="col">Location</th>
                  <th scope="col">Status</th>
                  <th scope="col"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((a) => (
                  <tr key={a.id} className={a.seen ? '' : 'row-unseen'}>
                    <td><StatusBadge status={a.type} /></td>
                    <th scope="row" className="fw-semibold">{a.name}</th>
                    <td>
                      <span className="d-block">{formatDateTime(a.createdAt)}</span>
                      <small className="text-muted-owl">{timeAgo(a.createdAt)}</small>
                    </td>
                    <td>
                      <a href={osmLink(a.location)} target="_blank" rel="noreferrer">
                        View on map<span className="visually-hidden"> (opens in a new tab)</span>
                      </a>
                    </td>
                    <td><StatusBadge status={a.seen ? 'seen' : 'new'} /></td>
                    <td className="text-end text-nowrap">
                      {trackIds.has(a.trackId) && (
                        <Link to={`/guardian/track/${a.trackId}`} className="btn btn-sm btn-primary me-2">
                          Live map
                        </Link>
                      )}
                      {!a.seen && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => markSeen(a)}
                          disabled={busyId === a.id}
                        >
                          Mark seen
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

export default Alerts
