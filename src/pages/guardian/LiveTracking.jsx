// LiveTracking.jsx — live map of one walker.
//
// Shows: start point, destination, the planned route (dashed) and the path walked so far (solid).
// SIMULATION: there is no real phone sending GPS, so while the status is "walking",
// a setInterval moves the walker ~60 m towards the destination every 3 seconds and
// saves the new location through dataService (like the app would write to Firebase).
// When they reach the destination the status becomes "arrived".
import { useState, useEffect, useRef } from 'react'
import { Link, useParams, useOutletContext } from 'react-router-dom'
import { Modal, Form } from 'react-bootstrap'
import {
  getLiveTrackById,
  getWalkSessionById,
  updateLiveTrack,
  updateWalkSessionMember,
  updateAlert,
  createAlert,
  resetDemoData,
} from '../../services/dataService'
import MapView from '../../components/MapView'
import StatusBadge from '../../components/StatusBadge'
import AlertBanner from '../../components/AlertBanner'
import Loading from '../../components/Loading'
import EmptyState from '../../components/EmptyState'
import Icon from '../../components/Icon'
import { distanceKm, formatDistance, moveTowards, toLatLng } from '../../utils/geo'
import { formatTime, arrivalText, timeAgo, initials } from '../../utils/format'

const TICK_MS = 3000 // how often the simulated phone sends a location
const STEP_METERS = 60 // how far the walker moves each tick (sped up for the demo)

function LiveTracking() {
  const { trackId } = useParams()
  const { people, alerts, loading: peopleLoading, reload } = useOutletContext()

  const [track, setTrack] = useState(null)
  const [start, setStart] = useState(null) // where the walk began (from walk_sessions)
  const [trail, setTrail] = useState([]) // [[lat, lng], ...] path walked so far
  const [loading, setLoading] = useState(true)
  const [simulate, setSimulate] = useState(true)
  const [follow, setFollow] = useState(true)
  const [confirmSafe, setConfirmSafe] = useState(false)

  // The interval callback needs the latest track, so we keep it in a ref too
  const trackRef = useRef(null)
  useEffect(() => {
    trackRef.current = track
  }, [track])

  // ---------- Load the track and its session ----------
  useEffect(() => {
    let cancelled = false // ignore the result if the user already left the page
    async function load() {
      setLoading(true)
      const t = await getLiveTrackById(trackId)
      const session = t ? await getWalkSessionById(t.sessionId) : null
      if (cancelled) return
      const startPoint = session?.members[t?.ownerUid]?.start || null
      setTrack(t)
      setStart(startPoint)
      setTrail(t && startPoint ? [toLatLng(startPoint), toLatLng(t.location)] : [])
      setLoading(false)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [trackId])

  // ---------- Simulated movement (only while walking) ----------
  const isWalking = track?.status === 'walking'
  useEffect(() => {
    if (!isWalking || !simulate) return

    const timer = setInterval(async () => {
      const t = trackRef.current
      if (!t) return
      const remaining = distanceKm(t.location, t.destination)
      let status = 'walking'
      let location

      if (remaining <= 0.05) {
        // within 50 m → arrived
        location = { lat: t.destination.lat, lng: t.destination.lng }
        status = 'arrived'
      } else {
        location = moveTowards(t.location, t.destination, STEP_METERS)
        // arrival check: still walking after the expected time → overdue
        if (Date.now() > new Date(t.expectedArrivalAt).getTime()) status = 'overdue'
      }

      const changes = { location, status, updatedAt: new Date().toISOString() }
      setTrack({ ...t, ...changes })
      setTrail((prev) => [...prev, toLatLng(location)])

      // Save — the same write the mobile app would make to Firebase
      await updateLiveTrack(t.id, changes)
      if (status === 'arrived') await updateWalkSessionMember(t.sessionId, t.ownerUid, { arrived: true, location })
      if (status === 'overdue') {
        await createAlert({
          type: 'overdue',
          uid: t.ownerUid,
          name: t.ownerName,
          sessionId: t.sessionId,
          trackId: t.id,
          location,
          createdAt: changes.updatedAt,
          seen: false,
        })
      }
      reload() // refresh the overview numbers / alert badge
    }, TICK_MS)

    return () => clearInterval(timer) // stop when leaving the page or pausing
  }, [isWalking, simulate, reload])

  // ---------- "Mark as safe" (after the guardian has reached them) ----------
  async function markSafe() {
    const changes = { status: 'safe', updatedAt: new Date().toISOString() }
    await updateLiveTrack(track.id, changes)
    // mark this walk's alerts as seen
    await Promise.all(alerts.filter((a) => a.trackId === track.id && !a.seen).map((a) => updateAlert(a.id, { seen: true })))
    setTrack({ ...track, ...changes })
    setConfirmSafe(false)
    reload()
  }

  // ---------- Demo: put every walk back to its starting state ----------
  async function resetDemo() {
    await resetDemoData()
    window.location.reload() // simplest way to reload every piece of data
  }

  // ---------- Render ----------
  if (loading || peopleLoading) return <Loading message="Loading live location…" />

  // Only show tracks of people who added this guardian
  const person = track && people.find((p) => p.uid === track.ownerUid)
  if (!track || !person) {
    return (
      <EmptyState icon="mapPin" title="Walk not found">
        <p>This walk doesn't exist, or the walker hasn't added you to their trusted circle.</p>
        <Link to="/guardian" className="btn btn-primary">Back to overview</Link>
      </EmptyState>
    )
  }

  const status = track.status
  const emergency = status === 'sos' || status === 'overdue'
  const active = ['walking', 'sos', 'overdue'].includes(status)
  const remainingKm = distanceKm(track.location, track.destination)
  const here = toLatLng(track.location)

  const markers = [
    start && { id: 'start', position: toLatLng(start), type: 'start', label: 'A', popup: `Start: ${start.address}` },
    { id: 'dest', position: toLatLng(track.destination), type: 'destination', label: 'B', popup: `Destination: ${track.destination.address}` },
    { id: 'walker', position: here, type: status === 'sos' ? 'sos' : 'walker', label: initials(track.ownerName), popup: `${track.ownerName} — ${timeAgo(track.updatedAt)}` },
  ].filter(Boolean)

  const lines = [
    start && { id: 'planned', positions: [toLatLng(start), toLatLng(track.destination)], variant: 'planned' },
    { id: 'walked', positions: trail, variant: 'walked' },
  ].filter(Boolean)

  return (
    <>
      <Link to="/guardian" className="back-link d-inline-flex align-items-center gap-1 mb-3">
        ← Back to overview
      </Link>

      {emergency && (
        <AlertBanner status={status} name={track.ownerName} phone={track.ownerPhone} since={track.updatedAt}>
          <button type="button" className="btn btn-light btn-sm fw-bold" onClick={() => setConfirmSafe(true)}>
            Mark as safe
          </button>
        </AlertBanner>
      )}

      {/* Screen readers hear status changes without looking at the map */}
      <p className="visually-hidden" aria-live="polite">
        {track.ownerName} status: {status}. {formatDistance(remainingKm)} from destination.
      </p>

      <div className="row g-4">
        {/* ---------- Map ---------- */}
        <div className="col-12 col-lg-8">
          <div className="owl-card p-2">
            <MapView
              markers={markers}
              lines={lines}
              follow={follow && active ? here : null}
              height={460}
              label={`Live map of ${track.ownerName}'s walk to ${track.destination.address}`}
            />
            <div className="d-flex flex-wrap gap-3 px-2 pt-2 small text-muted-owl map-legend">
              <span><span className="legend-dot legend-start" /> Start</span>
              <span><span className="legend-dot legend-dest" /> Destination</span>
              <span><span className="legend-line legend-walked" /> Walked</span>
              <span><span className="legend-line legend-planned" /> Planned route</span>
            </div>
          </div>
        </div>

        {/* ---------- Details ---------- */}
        <div className="col-12 col-lg-4">
          <div className="owl-card">
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="person-avatar" aria-hidden="true">{initials(track.ownerName)}</div>
              <div>
                <h1 className="h4 mb-1">{track.ownerName}</h1>
                <StatusBadge status={status} />
              </div>
            </div>

            <dl className="person-details mb-3">
              <dt>Walking with</dt>
              <dd>{track.partnerName}</dd>
              <dt>Destination</dt>
              <dd>{track.destination.address}</dd>
              {active && (
                <>
                  <dt>Expected arrival</dt>
                  <dd>
                    {formatTime(track.expectedArrivalAt)} ({arrivalText(track.expectedArrivalAt)})
                  </dd>
                  <dt>Distance left</dt>
                  <dd>{formatDistance(remainingKm)}</dd>
                </>
              )}
              <dt>Last update</dt>
              <dd>{timeAgo(track.updatedAt)}</dd>
            </dl>

            {track.ownerPhone && (
              <a href={`tel:${track.ownerPhone}`} className="btn btn-primary w-100 d-inline-flex justify-content-center align-items-center gap-2 mb-3">
                <Icon name="phone" size={18} /> Call {track.ownerName.split(' ')[0]}
              </a>
            )}

            {/* Demo controls */}
            <div className="demo-box small">
              <p className="fw-semibold mb-2">Demo controls</p>
              <Form.Check
                type="switch"
                id="sim-switch"
                label="Simulate movement"
                checked={simulate}
                disabled={!isWalking}
                onChange={(e) => setSimulate(e.target.checked)}
              />
              <Form.Check
                type="switch"
                id="follow-switch"
                label="Keep map centred on walker"
                checked={follow}
                onChange={(e) => setFollow(e.target.checked)}
              />
              {!isWalking && <p className="text-muted-owl mt-2 mb-0">Movement only runs while the status is “Walking”.</p>}
              <button type="button" className="btn btn-sm btn-outline-primary mt-2" onClick={resetDemo}>
                Reset demo data
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- Confirm "Mark as safe" ---------- */}
      <Modal show={confirmSafe} onHide={() => setConfirmSafe(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title as="h2" className="h5">Mark {track.ownerName} as safe?</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Only do this after you have spoken to them or reached them. Their alerts will be marked as seen.
        </Modal.Body>
        <Modal.Footer>
          <button type="button" className="btn btn-outline-primary" onClick={() => setConfirmSafe(false)}>
            Cancel
          </button>
          <button type="button" className="btn btn-success" onClick={markSafe}>
            Yes, they are safe
          </button>
        </Modal.Footer>
      </Modal>
    </>
  )
}

export default LiveTracking
