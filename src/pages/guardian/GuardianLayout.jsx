// GuardianLayout.jsx — the frame for all guardian pages:
// a header with the guardian's name, tabs (Overview / Alerts / Walk history),
// and the current page below. It loads the data ONCE (useGuardianData) and hands it
// to every child page through <Outlet context={...} />.
import { NavLink, Outlet } from 'react-router-dom'
import { Alert } from 'react-bootstrap'
import { useAuth } from '../../hooks/useAuth'
import { useGuardianData } from '../../hooks/useGuardianData'
import Icon from '../../components/Icon'

function GuardianLayout() {
  const { user } = useAuth()
  const data = useGuardianData(user.uid)
  const unseenAlerts = data.alerts.filter((a) => !a.seen).length

  const tabs = [
    { to: '/guardian', label: 'Overview', icon: 'users', end: true },
    { to: '/guardian/alerts', label: 'Alerts', icon: 'alert', badge: unseenAlerts },
    { to: '/guardian/history', label: 'Walk history', icon: 'route' },
  ]

  return (
    <>
      <header className="dash-header">
        <div className="container">
          <p className="dash-kicker mb-1">Guardian dashboard</p>
          <h1 className="h2 mb-3">Assalam-o-Alaikum, {user.name.split(' ')[0]}</h1>
          <nav aria-label="Guardian sections">
            <ul className="dash-tabs list-unstyled mb-0">
              {tabs.map((tab) => (
                <li key={tab.to}>
                  <NavLink to={tab.to} end={tab.end} className="dash-tab">
                    <Icon name={tab.icon} size={18} />
                    {tab.label}
                    {tab.badge > 0 && (
                      <span className="badge rounded-pill bg-danger ms-1">
                        {tab.badge}
                        <span className="visually-hidden"> new</span>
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
        {data.error ? <Alert variant="danger">{data.error}</Alert> : <Outlet context={data} />}
      </div>
    </>
  )
}

export default GuardianLayout
