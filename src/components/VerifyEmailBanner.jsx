// VerifyEmailBanner.jsx — the yellow bar shown to logged-in users who haven't verified
// their email yet, with a "Resend link" button. (Walkers can't post walks until then,
// and guardians aren't connected to anyone's trusted circle.)
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function VerifyEmailBanner() {
  const { user, resendVerification } = useAuth()
  const { pathname } = useLocation()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  if (!user || user.verified || pathname === '/verify-email') return null

  async function resend() {
    setBusy(true)
    try {
      setMessage((await resendVerification()).message)
    } catch (err) {
      setMessage(err.message)
    }
    setBusy(false)
  }

  const blocked = user.role === 'user' ? 'You can post walks once it is verified.' : 'Walkers who added you appear once it is verified.'

  return (
    <div className="verify-banner" role="status">
      <div className="container d-flex flex-wrap align-items-center justify-content-between gap-2 py-2">
        <span>
          <strong>Please verify your email.</strong> We sent a link to {user.email}. {blocked}
          {message && <span className="d-block small mt-1">{message}</span>}
        </span>
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={resend} disabled={busy}>
          {busy ? 'Sending…' : 'Resend link'}
        </button>
      </div>
    </div>
  )
}

export default VerifyEmailBanner
