// Overview.jsx — guardian home: everyone who added me to their trusted circle,
// each with a live status badge. Emergencies (SOS / Overdue) are shown first in red.
import { Link, useOutletContext } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import Loading from '../../components/Loading'
import EmptyState from '../../components/EmptyState'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import AlertBanner from '../../components/AlertBanner'
import Icon from '../../components/Icon'
import { timeAgo, formatTime, arrivalText, initials } from '../../utils/format'

const EMERGENCY = ['sos', 'overdue']

// Show the people who need help first, then walking, then the rest
const ORDER = { sos: 0, overdue: 1, walking: 2, arrived: 3, safe: 4, idle: 5 }
const statusOf = (person) => person.track?.status || 'idle'

function Overview() {
  const { user } = useAuth()
  const { loading, people, alerts } = useOutletContext()

  if (loading) return <Loading message="Loading your trusted circle…" />

  if (people.length === 0) {
    return (
      <EmptyState icon="users" title="No one has added you yet">
        <p className="mb-1">
          When someone adds <strong>{user.email}</strong> to their trusted circle in the Night Owl app,
          they will appear here.
        </p>
      </EmptyState>
    )
  }

  const sorted = [...people].sort((a, b) => ORDER[statusOf(a)] - ORDER[statusOf(b)])
  const emergencies = sorted.filter((p) => EMERGENCY.includes(statusOf(p)))
  const count = (statuses) => people.filter((p) => statuses.includes(statusOf(p))).length

  return (
    <>
      {/* ---------- Emergencies first ---------- */}
      {emergencies.map((p) => (
        <AlertBanner key={p.uid} status={statusOf(p)} name={p.name} phone={p.phone} since={p.track.updatedAt}>
          <Link to={`/guardian/track/${p.track.id}`} className="btn btn-light btn-sm fw-bold">
            Open live map
          </Link>
        </AlertBanner>
      ))}

      {/* ---------- Summary numbers ---------- */}
      <h2 className="visually-hidden">Summary</h2>
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard icon="users" label="People you follow" value={people.length} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard icon="walk" label="Walking now" value={count(['walking'])} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard icon="check" label="Arrived safely" value={count(['arrived', 'safe'])} tone="safe" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard
            icon="alert"
            label="Need attention"
            value={count(EMERGENCY)}
            tone={count(EMERGENCY) ? 'danger' : 'olive'}
            hint={`${alerts.filter((a) => !a.seen).length} unseen alerts`}
          />
        </div>
      </div>

      {/* ---------- One card per person ---------- */}
      <h2 className="h4 mb-3">Your trusted circle</h2>
      <div className="row g-4">
        {sorted.map((p) => {
          const status = statusOf(p)
          const t = p.track
          const isActive = t && ['walking', 'sos', 'overdue'].includes(status)
          return (
            <article key={p.uid} className="col-12 col-md-6 col-xl-4">
              <div className={`owl-card person-card h-100 ${EMERGENCY.includes(status) ? 'person-card-alert' : ''}`}>
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div className="person-avatar" aria-hidden="true">{initials(p.name)}</div>
                  <div className="flex-grow-1">
                    <h3 className="h5 mb-0">{p.name}</h3>
                    <small className="text-muted-owl">Added you as: {p.relation}</small>
                  </div>
                </div>

                <StatusBadge status={status} />

                {t ? (
                  <dl className="person-details mt-3 mb-3">
                    <dt>Going to</dt>
                    <dd>{t.destination.address}</dd>
                    <dt>Walking with</dt>
                    <dd>{t.partnerName}</dd>
                    {isActive && (
                      <>
                        <dt>Expected</dt>
                        <dd>
                          {formatTime(t.expectedArrivalAt)} ({arrivalText(t.expectedArrivalAt)})
                        </dd>
                      </>
                    )}
                    <dt>Last update</dt>
                    <dd>{timeAgo(t.updatedAt)}</dd>
                  </dl>
                ) : (
                  <p className="text-muted-owl mt-3">No walk right now.</p>
                )}

                <div className="d-flex gap-2 mt-auto">
                  {t && (
                    <Link
                      to={`/guardian/track/${t.id}`}
                      className={`btn btn-sm ${EMERGENCY.includes(status) ? 'btn-danger' : 'btn-primary'}`}
                    >
                      {isActive ? 'Track live' : 'View walk'}
                    </Link>
                  )}
                  {p.phone && (
                    <a href={`tel:${p.phone}`} className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1">
                      <Icon name="phone" size={14} /> Call
                    </a>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

export default Overview
