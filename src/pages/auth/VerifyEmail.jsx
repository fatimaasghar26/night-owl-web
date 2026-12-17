// VerifyEmail.jsx — the page the "verify your email" link opens: /verify-email?token=…
// It sends the token to the server once, then shows success or a clear error.
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AuthLayout from '../../components/AuthLayout'
import Loading from '../../components/Loading'
import Icon from '../../components/Icon'
import { useAuth } from '../../hooks/useAuth'
import { dashboardPath } from '../../services/authService'

function VerifyEmail() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const { user, verifyEmail } = useAuth()
  const [state, setState] = useState({ status: token ? 'checking' : 'error', message: token ? '' : 'This link is incomplete.' })
  const sent = useRef(false) // React may run effects twice in development: send the token once

  useEffect(() => {
    if (!token || sent.current) return
    sent.current = true
    verifyEmail(token)
      .then(() => setState({ status: 'done', message: '' }))
      .catch((err) => setState({ status: 'error', message: err.message }))
  }, [token, verifyEmail])

  if (state.status === 'checking') return <Loading message="Verifying your email…" />

  return (
    <AuthLayout title={state.status === 'done' ? 'Email verified' : "We couldn't verify your email"}>
      {state.status === 'done' ? (
        <>
          <p className="d-flex gap-2 align-items-start">
            <Icon name="check" size={24} className="text-success flex-shrink-0" />
            <span>Thank you — your email is confirmed. You can now use every part of Night Owl.</span>
          </p>
          <Link to={user ? dashboardPath(user.role) : '/login'} className="btn btn-primary btn-lg w-100">
            {user ? 'Go to my dashboard' : 'Log in'}
          </Link>
        </>
      ) : (
        <>
          <p role="alert">{state.message}</p>
          <p className="text-muted-owl">
            Log in and use <strong>Resend link</strong> in the yellow bar at the top to get a new one.
          </p>
          <Link to={user ? dashboardPath(user.role) : '/login'} className="btn btn-primary">
            {user ? 'Back to my dashboard' : 'Log in'}
          </Link>
        </>
      )}
    </AuthLayout>
  )
}

export default VerifyEmail
