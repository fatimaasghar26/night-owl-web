// WalkerHome.jsx — the walker's page (/walk). It shows one of three things:
//   1. Nothing planned   → the "Plan a walk" form
//   2. Waiting           → "Looking for a partner…" (the page checks again every 5 s)
//   3. Walking together  → live map, my partner, and the SOS / I've arrived / End walk buttons
// The trusted circle card is always shown on the side.
//
// LOCATION SHARING: while walking, the browser's GPS (navigator.geolocation.watchPosition)
// sends my position to the server, so my guardians see me move on their map.
import { useState, useEffect, useCallback } from 'react'
import { Alert } from 'react-bootstrap'
import { getMyWalk, cancelWalk, pressSos, markArrived, shareLocation } from '../../services/dataService'
import { useAuth } from '../../hooks/useAuth'
import PageHeader from '../../components/PageHeader'
import Loading from '../../components/Loading'
import MapView from '../../components/MapView'
import StatusBadge from '../../components/StatusBadge'
import ConfirmModal from '../../components/ConfirmModal'
import Icon from '../../components/Icon'
import { toLatLng } from '../../utils/geo'
import { formatTime, formatDateTime, arrivalText } from '../../utils/format'
import PlanWalk from './PlanWalk'
import TrustedCircle from './TrustedCircle'

const REFRESH_MS = 5000

function WalkerHome() {
  const { user } = useAuth()
  const [walk, setWalk] = useState(null) // what GET /api/walker/walk returned
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [sharing, setSharing] = useState(false) // is my GPS being sent?
  const [confirm, setConfirm] = useState(null) // 'sos' | 'cancel' | null
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      setWalk(await getMyWalk())
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }, [])

  // Load now, then refresh every 5 seconds (to see a match, or my partner moving)
  useEffect(() => {
    // load() is async: it only sets state after the data arrives, so this is safe
    // oxlint-disable-next-line react/set-state-in-effect
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  // Share my GPS location while I'm walking and sharing is switched on
  const walking = Boolean(walk?.session)
  useEffect(() => {
    if (!walking || !sharing || !navigator.geolocation) return
    const watchId = navigator.geolocation.watchPosition(
      (pos) => shareLocation(pos.coords.latitude, pos.coords.longitude).catch(() => {}),
      () => {
        setSharing(false)
        setError('Location access was blocked. Allow it in your browser to share your location.')
      },
      { enableHighAccuracy: true },
    )
    return () => navigator.geolocation.clearWatch(watchId)
  }, [walking, sharing])

  // Runs one walk action (SOS, arrived, cancel), then reloads
  async function run(action, successText) {
    setBusy(true)
    try {
      const result = await action()
      setNotice(result?.message || successText)
      await load()
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
    setConfirm(null)
  }

  if (!walk && !error) return <Loading message="Loading your walk…" />

  return (
    <>
      <PageHeader title={`Hi, ${user.name.split(' ')[0]}`} subtitle="Walk together, arrive safe." />
      <div className="container py-4">
        {error && <Alert variant="danger" role="alert">{error}</Alert>}
        {notice && (
          <Alert variant="success" role="status" dismissible onClose={() => setNotice('')}>
            {notice}
          </Alert>
        )}

        <div className="row g-4">
          <div className="col-12 col-lg-7">
            {walk?.session ? (
              <WalkingNow walk={walk} sharing={sharing} setSharing={setSharing} busy={busy}
                onSos={() => setConfirm('sos')}
                onArrived={() => run(markArrived, "Glad you're home safe! Your walk is complete.")}
                onEnd={() => setConfirm('cancel')} />
            ) : walk?.request ? (
              <Waiting request={walk.request} busy={busy} onCancel={() => run(cancelWalk)} />
            ) : (
              <PlanWalk onPlanned={setWalk} />
            )}
          </div>
          <div className="col-12 col-lg-5">
            <TrustedCircle />
          </div>
        </div>
      </div>

      <ConfirmModal
        show={confirm === 'sos'}
        title="Send SOS?"
        confirmText="Send SOS"
        variant="danger"
        busy={busy}
        onConfirm={() => run(pressSos, 'SOS sent. Your trusted circle can see your location.')}
        onCancel={() => setConfirm(null)}
      >
        Everyone in your trusted circle will get an SOS alert with your location.
      </ConfirmModal>
      <ConfirmModal
        show={confirm === 'cancel'}
        title="End this walk?"
        confirmText="End walk"
        busy={busy}
        onConfirm={() => run(cancelWalk)}
        onCancel={() => setConfirm(null)}
      >
        Your walk will stop for you and your partner. Only do this if you're both safe.
      </ConfirmModal>
    </>
  )
}

// ---------- 2. Waiting for a partner ----------
function Waiting({ request, busy, onCancel }) {
  return (
    <section className="card shadow-sm">
      <div className="card-body text-center py-5">
        <div className="spinner-border text-primary mb-3" aria-hidden="true" />
        <h2 className="h5">Looking for a walking partner…</h2>
        <p className="mb-1">
          {request.start.address} → {request.destination.address}
        </p>
        <p className="small text-muted-owl">Leaving {formatDateTime(request.departAt)}. This page updates by itself.</p>
        <button type="button" className="btn btn-outline-danger" onClick={onCancel} disabled={busy}>
          Cancel this walk
        </button>
      </div>
    </section>
  )
}

// ---------- 3. Walking together ----------
function WalkingNow({ walk, sharing, setSharing, busy, onSos, onArrived, onEnd }) {
  const { myTrack, partner, start } = walk
  const markers = [
    { id: 'me', position: toLatLng(myTrack.location), type: myTrack.status === 'sos' ? 'sos' : 'walker', label: 'Me' },
    { id: 'dest', position: toLatLng(myTrack.destination), type: 'destination', label: '', popup: myTrack.destination.address },
  ]
  if (start) markers.push({ id: 'start', position: toLatLng(start), type: 'start', label: '', popup: 'Start' })
  if (partner.track) {
    markers.push({ id: 'partner', position: toLatLng(partner.track.location), type: 'walker', label: partner.name?.[0], popup: partner.name })
  }

  return (
    <section className="card shadow-sm" aria-labelledby="walking-title">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
          <div>
            <h2 id="walking-title" className="h5 mb-1">Walking with {partner.name}</h2>
            <p className="small mb-0">
              To {myTrack.destination.address} · expected by {formatTime(myTrack.expectedArrivalAt)} (
              {arrivalText(myTrack.expectedArrivalAt)})
            </p>
            {partner.phone && (
              <a className="small" href={`tel:${partner.phone}`}>
                <Icon name="phone" size={14} /> Call {partner.name?.split(' ')[0]}
              </a>
            )}
          </div>
          <StatusBadge status={myTrack.status} />
        </div>

        <MapView markers={markers} follow={toLatLng(myTrack.location)} height={340} label="Map of my walk" />

        <div className="form-check form-switch my-3">
          <input id="share-gps" type="checkbox" className="form-check-input" role="switch"
            checked={sharing} onChange={(e) => setSharing(e.target.checked)} />
          <label htmlFor="share-gps" className="form-check-label">Share my live location (uses this device's GPS)</label>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-danger btn-lg flex-grow-1" onClick={onSos} disabled={busy}>
            <Icon name="alert" size={18} /> SOS
          </button>
          <button type="button" className="btn btn-success btn-lg flex-grow-1" onClick={onArrived} disabled={busy}>
            <Icon name="check" size={18} /> I've arrived
          </button>
          <button type="button" className="btn btn-outline-primary" onClick={onEnd} disabled={busy}>
            End walk
          </button>
        </div>
      </div>
    </section>
  )
}

export default WalkerHome
