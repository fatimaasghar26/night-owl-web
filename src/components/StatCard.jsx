// StatCard.jsx — a small card with an icon, a big number and a label.
// Used on the guardian overview and the admin dashboard (KPI cards).
// tone: 'olive' (default) | 'safe' | 'danger' | 'warning'
import Icon from './Icon'

function StatCard({ icon, label, value, tone = 'olive', hint }) {
  return (
    <article className={`owl-card stat-card stat-${tone} h-100`}>
      <div className="stat-card-icon" aria-hidden="true">
        <Icon name={icon} size={24} />
      </div>
      <div>
        <p className="stat-card-value mb-0">{value}</p>
        <p className="stat-card-label mb-0">{label}</p>
        {hint && <p className="small text-muted-owl mb-0">{hint}</p>}
      </div>
    </article>
  )
}

export default StatCard
