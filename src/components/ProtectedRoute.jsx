// ProtectedRoute.jsx — a "guard" in front of private pages.
//   Not logged in      → send to /login (and remember where they wanted to go)
//   Wrong role         → send to their own dashboard
//   Allowed            → show the page (<Outlet /> = the nested route)
// Usage in App.jsx: <Route element={<ProtectedRoute roles={['admin']} />}> ...admin routes... </Route>
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { dashboardPath } from '../services/authService'
import Loading from './Loading'

function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading message="Checking your login…" />

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={dashboardPath(user.role)} replace />
  }

  return <Outlet />
}

export default ProtectedRoute
