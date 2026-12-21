// StatusBadge.jsx — a coloured pill for any status in the system.
// It always shows an icon AND a word, so the meaning never depends on colour alone.
// Usage: <StatusBadge status="sos" />
import Icon from './Icon'

const STATUS = {
  // live_tracks
  walking: { label: 'Walking', tone: 'info', icon: 'walk' },
  arrived: { label: 'Arrived safely', tone: 'safe', icon: 'check' },
  safe: { label: 'Marked safe', tone: 'safe', icon: 'check' },
  sos: { label: 'SOS', tone: 'danger', icon: 'alert' },
  overdue: { label: 'Overdue', tone: 'warning', icon: 'clock' },
  idle: { label: 'Not walking', tone: 'muted', icon: 'moon' },
  // walk_sessions / walk_requests
  active: { label: 'Active', tone: 'info', icon: 'walk' },
  matched: { label: 'Matched', tone: 'info', icon: 'users' },
  proposed: { label: 'Proposed', tone: 'muted', icon: 'chat' },
  completed: { label: 'Completed', tone: 'safe', icon: 'check' },
  cancelled: { label: 'Cancelled', tone: 'muted', icon: 'alert' },
  declined: { label: 'Declined', tone: 'muted', icon: 'alert' },
  open: { label: 'Open', tone: 'warning', icon: 'clock' },
  // alerts
  new: { label: 'New', tone: 'danger', icon: 'alert' },
  seen: { label: 'Seen', tone: 'muted', icon: 'check' },
  // reports
  resolved: { label: 'Resolved', tone: 'safe', icon: 'check' },
  dismissed: { label: 'Dismissed', tone: 'muted', icon: 'alert' },
  // users
  verified: { label: 'Verified', tone: 'safe', icon: 'shield' },
  unverified: { label: 'Unverified', tone: 'warning', icon: 'clock' },
  blocked: { label: 'Blocked', tone: 'danger', icon: 'alert' },
}

function StatusBadge({ status, label }) {
  const info = STATUS[status] || { label: status, tone: 'muted', icon: 'check' }
  return (
    <span className={`status-badge status-${info.tone}`}>
      <Icon name={info.icon} size={14} strokeWidth={2.2} />
      {label || info.label}
    </span>
  )
}

export default StatusBadge
