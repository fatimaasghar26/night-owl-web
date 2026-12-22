// WalkerHome.jsx — the walker's page (/walk). It shows one of three things:
//   1. Nothing planned   → the "Plan a walk" form
//   2. Looking           → ranked partners: send / accept / decline / withdraw walk requests
//                          (Matches.jsx; the page checks again every 5 s)
//   3. Walking together  → live map, my partner, chat, and the SOS / I've arrived / End walk buttons
// The trusted circle card is always shown on the side.
//
// LOCATION SHARING: while walking, the browser's GPS (navigator.geolocation.watchPosition)
// sends my position to the server, so my guardians see me move on their map.
// It is ON by default for each walk. If I switch it off, that choice is remembered for
// this walk (also after a page reload). Pressing SOS always tries one fresh GPS reading.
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
import { formatTime, arrivalText } from '../../utils/format'
import PlanWalk from './PlanWalk'
import TrustedCircle from './TrustedCircle'
import Matches from './Matches'
import Chat from './Chat'
import SosCalls from './SosCalls'

const REFRESH_MS = 5000
const SHARE_OFF_KEY = 'nightowl.shareOffWalk' // the id of the walk where I switched sharing off

// localStorage can be blocked (private mode), so every access is guarded
const readShareOff = () => {
  try {
    return localStorage.getItem(SHARE_OFF_KEY)
  } catch {
    return null
  }
}

// One GPS reading for the SOS. Never blocks the SOS for long: gives up after 5 seconds.
function freshPosition() {
  if (!navigator.geolocation) return Promise.resolve(null)
  return new Promise((resolve) => {
    const giveUp = setTimeout(() => resolve(null), 5000)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearTimeout(giveUp)
        resolve(pos.coords)
      },
      () => {
        clearTimeout(giveUp)
        resolve(null)
      },
      { enableHighAccuracy: true, timeout: 4000, maximumAge: 10000 },
    )
  })
}

function WalkerHome() {
  const { user } = useAuth()
  const [walk, setWalk] = useState(null) // what GET /api/walker/walk returned
  // Two separate messages: the 5-second refresh only ever touches `loadError`, so a failed
  // action (SOS, arrived, end walk) stays on screen until the walker dismisses it.
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [shareOffWalk, setShareOffWalk] = useState(readShareOff) // walk where I switched sharing off
  const [gpsError, setGpsError] = useState('') // kept apart from `error`: the 5-second refresh clears that one
  const [confirm, setConfirm] = useState(null) // 'sos' | 'cancel' | null
  const [busy, setBusy] = useState(false)
  const [sosFailed, setSosFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      setWalk(await getMyWalk())
      setLoadError('')
    } catch (err) {
      setLoadError(err.message)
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
  const walkId = walk?.session?.id ?? null
  const sharing = Boolean(walkId) && shareOffWalk !== walkId

  function setSharing(on) {
    setGpsError('')
    const value = on ? null : walkId
    setShareOffWalk(value)
    try {
      if (value) localStorage.setItem(SHARE_OFF_KEY, value)
      else localStorage.removeItem(SHARE_OFF_KEY)
    } catch {
      // storage blocked: the choice still works until the page is reloaded
    }
  }

  useEffect(() => {
    if (!sharing || !navigator.geolocation) return
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsError('')
        shareLocation(pos.coords.latitude, pos.coords.longitude).catch(() => {})
      },
      (err) => {
        // Only a refusal switches sharing off. A weak signal or a timeout is temporary:
        // the watch keeps trying by itself.
        if (err.code === err.PERMISSION_DENIED) {
          setSharing(false)
          setGpsError('Location access is blocked, so your guardians cannot see where you are. Allow it in your browser settings, then switch sharing on.')
        }
      },
      { enableHighAccuracy: true },
    )
    return () => navigator.geolocation.clearWatch(watchId)
    // setSharing only uses walkId, which is already listed through `sharing`
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [sharing])

  // Runs one walk action (SOS, arrived, cancel), then reloads
  async function run(action, successText) {
    setBusy(true)
    setError('')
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

  async function sendSos() {
    setSosFailed(false)
    try {
      const pos = await freshPosition()
      return await pressSos(pos?.latitude, pos?.longitude)
    } catch (err) {
      setSosFailed(true)
      throw err
    }
  }

  if (!walk && !loadError) return <Loading message="Loading your walk…" />

  return (
    <>
      <PageHeader title={`Hi, ${user.name.split(' ')[0]}`} subtitle="Walk together, arrive safe." />
      <div className="container py-4">
        {loadError && <Alert variant="danger" role="alert">{loadError}</Alert>}
        {error && <Alert variant="danger" role="alert" dismissible onClose={() => setError('')}>{error}</Alert>}
        {gpsError && <Alert variant="warning" role="alert">{gpsError}</Alert>}
        {notice && (
          <Alert variant="success" role="status" dismissible onClose={() => setNotice('')}>
            {notice}
          </Alert>
        )}

        <div className="row g-4">
          <div className="col-12 col-lg-7">
            {walk?.session ? (
              <>
                <WalkingNow walk={walk} sosFailed={sosFailed} sharing={sharing} setSharing={setSharing} busy={busy}
                  onSos={() => setConfirm('sos')}
                  onArrived={() => run(markArrived, "Glad you're home safe! Your walk is complete.")}
                  onEnd={() => setConfirm('cancel')} />
                <Chat sessionId={walk.session.id} myUid={user.uid} partnerName={walk.partner.name} />
              </>
            ) : walk?.request ? (
              <Matches walk={walk} busy={busy} onChange={setWalk} onNotice={setNotice} onCancel={() => run(cancelWalk)} />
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
        onConfirm={() => run(sendSos)}
        onCancel={() => setConfirm(null)}
      >
        Contacts with an email address are emailed your current location (if your GPS is available). Linked guardians also see
        the alert on their dashboard. No SMS is sent.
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

// ---------- 3. Walking together ----------
function WalkingNow({ walk, sosFailed, sharing, setSharing, busy, onSos, onArrived, onEnd }) {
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
          </div>
          <StatusBadge status={myTrack.status} />
        </div>

        <MapView markers={markers} follow={toLatLng(myTrack.location)} height={340} label="Map of my walk" />

        <div className="form-check form-switch my-3">
          <input id="share-gps" type="checkbox" className="form-check-input" role="switch"
            checked={sharing} onChange={(e) => setSharing(e.target.checked)} />
          <label htmlFor="share-gps" className="form-check-label">Share my live location with my guardians (uses this device's GPS)</label>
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

        <SosCalls show={myTrack.status === 'sos' || sosFailed} failed={myTrack.status !== 'sos'} />
      </div>
    </section>
  )
}

export default WalkerHome
