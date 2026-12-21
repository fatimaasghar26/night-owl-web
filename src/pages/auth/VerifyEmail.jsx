// VerifyEmail.jsx — the page the "verify your email" link opens: /verify-email?token=…
//
// The email is only verified when the person CLICKS the button. Opening the page does
// nothing by itself: mail scanners open links automatically, and would otherwise
// verify accounts (and use up the link) before the real person ever sees it.
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Spinner } from 'react-bootstrap'
import AuthLayout from '../../components/AuthLayout'
import Icon from '../../components/Icon'
import { useAuth } from '../../hooks/useAuth'
import { dashboardPath } from '../../services/authService'

function VerifyEmail() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const { user, verifyEmail } = useAuth()

  // ready → checking → done / error
  const [status, setStatus] = useState(token ? 'ready' : 'error')
  const [message, setMessage] = useState(token ? '' : 'This link is incomplete.')

  async function confirm() {
    setStatus('checking')
    try {
      await verifyEmail(token)
      setStatus('done')
    } catch (err) {
      setMessage(err.message)
      setStatus('error')
    }
  }

  const homeLink = (
    <Link to={user ? dashboardPath(user.role) : '/login'} className="btn btn-primary btn-lg w-100">
      {user ? 'Go to my dashboard' : 'Log in'}
    </Link>
  )

  if (status === 'done') {
    return (
      <AuthLayout title="Email verified">
        <p className="d-flex gap-2 align-items-start">
          <Icon name="check" size={24} className="text-success flex-shrink-0" />
          <span>Thank you — your email is confirmed. You can now use every part of Night Owl.</span>
        </p>
        {homeLink}
      </AuthLayout>
    )
  }

  if (status === 'error') {
    return (
      <AuthLayout title="We couldn't verify your email">
        <p role="alert">{message}</p>
        <p className="text-muted-owl">
          Log in and use <strong>Resend link</strong> in the yellow bar at the top to get a new one.
        </p>
        {homeLink}
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Confirm your email">
      <p>Press the button below to finish setting up your Night Owl account.</p>
      <button type="button" className="btn btn-primary btn-lg w-100" onClick={confirm} disabled={status === 'checking'}>
        {status === 'checking' ? (
          <>
            <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
            Verifying…
          </>
        ) : (
          'Verify my email'
        )}
      </button>
    </AuthLayout>
  )
}

export default VerifyEmail
