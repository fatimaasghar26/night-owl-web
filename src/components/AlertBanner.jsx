// AlertBanner.jsx — the red emergency banner for SOS or Overdue.
// Shows what happened + one-tap helpline buttons (Police 15, Rescue 1122, Madadgar 1098).
// `children` = extra buttons, e.g. "Track live" or "Mark as safe".
import Icon from './Icon'
import { HELPLINES } from '../data/siteContent'
import { timeAgo } from '../utils/format'

function AlertBanner({ status, name, phone, since, children }) {
  const isSos = status === 'sos'
  return (
    <section className={`alert-banner ${isSos ? 'alert-banner-sos' : 'alert-banner-overdue'}`} role="alert">
      <div className="d-flex gap-3 align-items-start">
        <div className="alert-banner-icon" aria-hidden="true">
          <Icon name={isSos ? 'alert' : 'clock'} size={26} />
        </div>
        <div className="flex-grow-1">
          <h2 className="h5 mb-1">
            {isSos ? `SOS from ${name}` : `${name} has not confirmed arrival`}
          </h2>
          <p className="mb-3">
            {isSos
              ? 'They pressed the SOS button. Call them now, and contact the helplines if you cannot reach them.'
              : 'Their expected arrival time has passed. Try calling them first.'}
            {since && <span className="d-block small mt-1">Last update {timeAgo(since)}</span>}
          </p>
          <div className="d-flex flex-wrap gap-2">
            {phone && (
              <a href={`tel:${phone}`} className="btn btn-light btn-sm d-inline-flex align-items-center gap-1">
                <Icon name="phone" size={16} /> Call {name.split(' ')[0]}
              </a>
            )}
            {HELPLINES.map((h) => (
              <a
                key={h.number}
                href={`tel:${h.number}`}
                className="btn btn-outline-light btn-sm"
                aria-label={`Call ${h.name} on ${h.number}`}
              >
                {h.name} {h.number}
              </a>
            ))}
            {children}
          </div>
        </div>
      </div>
    </section>
  )
}

export default AlertBanner
