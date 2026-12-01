// SosLog.jsx — every SOS and overdue alert in the system.
// Filters + search, "Mark seen", and a map preview of the alert location in a modal.
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Alert, Modal } from 'react-bootstrap'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getAlerts, getLiveTracks, updateAlert } from '../../services/dataService'
import Loading from '../../components/Loading'
import EmptyState from '../../components/EmptyState'
import StatusBadge from '../../components/StatusBadge'
import TablePagination from '../../components/TablePagination'
import MapView from '../../components/MapView'
import { formatDateTime, timeAgo, osmLink, initials } from '../../utils/format'
import { toLatLng } from '../../utils/geo'

const PAGE_SIZE = 8

async function loadSosPage() {
  const [alerts, tracks] = await Promise.all([getAlerts(), getLiveTracks()])
  return {
    alerts: [...alerts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    tracks,
  }
}

function SosLog() {
  const { refreshCounts } = useOutletContext()
  const { data, loading, error, reload } = useAsyncData(loadSosPage)
  const [type, setType] = useState('all')
  const [seen, setSeen] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [preview, setPreview] = useState(null) // alert shown on the map
  const [busyId, setBusyId] = useState(null)

  if (loading) return <Loading message="Loading SOS log…" />
  if (error) return <Alert variant="danger">{error}</Alert>

  const { alerts, tracks } = data
  const q = search.trim().toLowerCase()
  const filtered = alerts.filter(
    (a) =>
      (type === 'all' || a.type === type) &&
      (seen === 'all' || (seen === 'new' ? !a.seen : a.seen)) &&
      a.name.toLowerCase().includes(q),
  )
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  // The live track tells us the walker's destination (only for recent alerts)
  const trackOf = (a) => tracks.find((t) => t.id === a.trackId)

  const filterSetter = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }

  async function markSeen(a) {
    setBusyId(a.id)
    try {
      await updateAlert(a.id, { seen: true })
      await reload()
      refreshCounts()
      if (preview?.id === a.id) setPreview({ ...a, seen: true })
    } catch (err) {
      window.alert(err.message) // rare (e.g. lost connection) — a simple popup is enough
    }
    setBusyId(null)
  }

  // Markers for the preview map: alert point (+ destination if we know it)
  function previewMarkers(a) {
    const t = trackOf(a)
    return [
      { id: 'alert', position: toLatLng(a.location), type: a.type === 'sos' ? 'sos' : 'walker', label: initials(a.name), popup: `${a.name} — ${a.type.toUpperCase()}` },
      t && { id: 'dest', position: toLatLng(t.destination), type: 'destination', label: 'B', popup: `Destination: ${t.destination.address}` },
    ].filter(Boolean)
  }

  return (
    <section aria-labelledby="sos-title">
      <h2 id="sos-title" className="h4 mb-3">
        SOS &amp; overdue log <span className="text-muted-owl fs-6">({alerts.filter((a) => !a.seen).length} unseen)</span>
      </h2>

      <div className="owl-card filter-bar mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-12 col-md-5">
            <label htmlFor="sos-search" className="form-label small mb-1">Search by name</label>
            <input id="sos-search" type="search" className="form-control" value={search} onChange={filterSetter(setSearch)} />
          </div>
          <div className="col-6 col-md-3">
            <label htmlFor="sos-type" className="form-label small mb-1">Type</label>
            <select id="sos-type" className="form-select" value={type} onChange={filterSetter(setType)}>
              <option value="all">All types</option>
              <option value="sos">SOS</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
          <div className="col-6 col-md-4">
            <label htmlFor="sos-seen" className="form-label small mb-1">Status</label>
            <select id="sos-seen" className="form-select" value={seen} onChange={filterSetter(setSeen)}>
              <option value="all">New and seen</option>
              <option value="new">New only</option>
              <option value="seen">Seen only</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="check" title="No alerts match your filters" />
      ) : (
        <>
          <div className="owl-card p-0 overflow-hidden">
            <div className="table-responsive" tabIndex={0} role="region" aria-label="Scrollable table">
              <table className="table owl-table align-middle mb-0">
                <caption className="visually-hidden">All SOS and overdue alerts, newest first</caption>
                <thead>
                  <tr>
                    <th scope="col">Type</th>
                    <th scope="col">Person</th>
                    <th scope="col">Time</th>
                    <th scope="col">Walk</th>
                    <th scope="col">Status</th>
                    <th scope="col"><span className="visually-hidden">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((a) => (
                    <tr key={a.id} className={a.seen ? '' : 'row-unseen'}>
                      <td><StatusBadge status={a.type} /></td>
                      <th scope="row" className="fw-semibold">{a.name}</th>
                      <td>
                        <span className="d-block text-nowrap">{formatDateTime(a.createdAt)}</span>
                        <small className="text-muted-owl">{timeAgo(a.createdAt)}</small>
                      </td>
                      <td><code className="small">{a.sessionId || '—'}</code></td>
                      <td><StatusBadge status={a.seen ? 'seen' : 'new'} /></td>
                      <td className="text-end text-nowrap">
                        <button type="button" className="btn btn-sm btn-primary me-1" onClick={() => setPreview(a)}>
                          Map<span className="visually-hidden"> of {a.name}'s alert</span>
                        </button>
                        {!a.seen && (
                          <button type="button" className="btn btn-sm btn-outline-primary" disabled={busyId === a.id} onClick={() => markSeen(a)}>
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
          <TablePagination page={currentPage} pageSize={PAGE_SIZE} totalItems={filtered.length} onChange={setPage} />
        </>
      )}

      {/* ---------- Map preview ---------- */}
      <Modal show={Boolean(preview)} onHide={() => setPreview(null)} centered size="lg">
        {preview && (
          <>
            <Modal.Header closeButton>
              <Modal.Title as="h2" className="h5 d-flex align-items-center gap-2">
                <StatusBadge status={preview.type} /> {preview.name}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <MapView
                markers={previewMarkers(preview)}
                height={340}
                label={`Map showing where ${preview.name}'s ${preview.type} alert was raised`}
              />
              <dl className="person-details mt-3 mb-0">
                <dt>Raised</dt>
                <dd>{formatDateTime(preview.createdAt)} ({timeAgo(preview.createdAt)})</dd>
                <dt>Coordinates</dt>
                <dd>
                  {preview.location.lat.toFixed(5)}, {preview.location.lng.toFixed(5)} ·{' '}
                  <a href={osmLink(preview.location)} target="_blank" rel="noreferrer">
                    Open in OpenStreetMap<span className="visually-hidden"> (new tab)</span>
                  </a>
                </dd>
                {trackOf(preview) && (
                  <>
                    <dt>Heading to</dt>
                    <dd>{trackOf(preview).destination.address} with {trackOf(preview).partnerName}</dd>
                    <dt>Current status</dt>
                    <dd><StatusBadge status={trackOf(preview).status} /></dd>
                  </>
                )}
              </dl>
            </Modal.Body>
            <Modal.Footer>
              {!preview.seen && (
                <button type="button" className="btn btn-primary" disabled={busyId === preview.id} onClick={() => markSeen(preview)}>
                  Mark seen
                </button>
              )}
              <button type="button" className="btn btn-outline-primary" onClick={() => setPreview(null)}>
                Close
              </button>
            </Modal.Footer>
          </>
        )}
      </Modal>
    </section>
  )
}

export default SosLog
