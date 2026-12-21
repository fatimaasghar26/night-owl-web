// AdminLayout.jsx — frame for all admin pages: header + tabs
// (Dashboard / Users / Reports / SOS Log) with red counters for things that need action.
// Pages call refreshCounts() (from the Outlet context) after they change something.
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getReports, getAlerts } from '../../services/dataService'
import Icon from '../../components/Icon'

// Defined outside the component so useAsyncData gets the same function every render
async function loadCounts() {
  const [reports, alerts] = await Promise.all([getReports(), getAlerts()])
  return {
    openReports: reports.filter((r) => r.status === 'open').length,
    unseenSos: alerts.filter((a) => !a.seen).length,
  }
}

function AdminLayout() {
  const { user } = useAuth()
  const { data: counts, reload } = useAsyncData(loadCounts)

  const tabs = [
    { to: '/admin', label: 'Dashboard', icon: 'chart', end: true },
    { to: '/admin/users', label: 'Users', icon: 'users' },
    { to: '/admin/reports', label: 'Reports', icon: 'flag', badge: counts?.openReports, badgeText: 'open' },
    { to: '/admin/sos', label: 'SOS log', icon: 'alert', badge: counts?.unseenSos, badgeText: 'unseen' },
    { to: '/admin/feedback', label: 'Feedback', icon: 'mail' },
  ]

  return (
    <>
      <header className="dash-header">
        <div className="container">
          <p className="dash-kicker mb-1">Admin panel</p>
          <h1 className="h2 mb-3">Night Owl control room</h1>
          <p className="visually-hidden">Signed in as {user.name}</p>
          <nav aria-label="Admin sections">
            <ul className="dash-tabs list-unstyled mb-0">
              {tabs.map((tab) => (
                <li key={tab.to}>
                  <NavLink to={tab.to} end={tab.end} className="dash-tab">
                    <Icon name={tab.icon} size={18} />
                    {tab.label}
                    {tab.badge > 0 && (
                      <span className="badge rounded-pill bg-danger ms-1">
                        {tab.badge}
                        <span className="visually-hidden"> {tab.badgeText}</span>
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <div className="container py-4">
        <Outlet context={{ refreshCounts: reload }} />
      </div>
    </>
  )
}

export default AdminLayout
