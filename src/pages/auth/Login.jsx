// Login.jsx — two ways to log in:
//   1. University Email tab: email (.edu.pk) + password
//   2. Phone tab: 03XX-XXXXXXX → "Send code" → enter the 6-digit OTP
// Plus a role choice (Walker / Guardian / Admin). After login we go back to the page the
// user originally wanted, or to their dashboard.
import { useState, useEffect } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Tabs, Tab, Alert, Spinner } from 'react-bootstrap'
import AuthLayout from '../../components/AuthLayout'
import RolePicker from '../../components/RolePicker'
import PasswordInput from '../../components/PasswordInput'
import { useAuth } from '../../hooks/useAuth'
import { dashboardPath, ROLE_NAMES, peekFlashMessage, clearFlashMessage } from '../../services/authService'
import { getPublicConfig } from '../../services/dataService'
import { validateUniEmail, validatePhone, formatPhone } from '../../utils/validation'

const RESEND_SECONDS = 30

function Login() {
  const { user, loginWithEmail, requestOtp, verifyOtp } = useAuth()
  const location = useLocation()

  const [role, setRole] = useState('user')
  const [tab, setTab] = useState('email')
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Email tab
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailErrors, setEmailErrors] = useState({})

  // Phone tab
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [demoCode, setDemoCode] = useState('') // shown on screen because there is no real SMS
  const [phoneErrors, setPhoneErrors] = useState({})
  const [resendIn, setResendIn] = useState(0)

  // One-time message left by another page, e.g. "Your account has been deleted."
  const [flash] = useState(peekFlashMessage)
  useEffect(() => {
    clearFlashMessage() // shown once only
  }, [])

  // Which optional features the server has on (GET /api/config):
  //   phoneLogin   → show the Phone tab (only while there's a way to get the code)
  //   demoAccounts → demo walker + guardian EMAILS for presentations (never a password)
  // Until it answers, show neither — the safe default.
  const [config, setConfig] = useState({ phoneLogin: false, demoAccounts: [] })
  useEffect(() => {
    getPublicConfig()
      .then(setConfig)
      .catch(() => {}) // server unreachable → email login still shown
  }, [])

  // Countdown for "Resend code" (ticks once per second while > 0)
  useEffect(() => {
    if (resendIn <= 0) return
    const timer = setTimeout(() => setResendIn(resendIn - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendIn])

  // Already logged in? Go straight to the dashboard
  // Logged in (already, or just now) → go back to the page they wanted, or their dashboard.
  // This one redirect handles both cases, so the login functions below only need to log in.
  if (user) return <Navigate to={location.state?.from || dashboardPath(user.role)} replace />


  // ---------- Email login ----------
  async function handleEmailLogin(e) {
    e.preventDefault()
    setServerError('')
    const errors = {
      email: validateUniEmail(email),
      password: password ? '' : 'Please enter your password.',
    }
    setEmailErrors(errors)
    if (errors.email || errors.password) return

    setSubmitting(true)
    try {
      await loginWithEmail(email, password, role) // success → user is set → redirect above
    } catch (err) {
      setServerError(err.message)
      setSubmitting(false)
    }
  }

  // ---------- Phone login: step 1, send code ----------
  async function handleSendCode(e) {
    e?.preventDefault()
    setServerError('')
    const error = validatePhone(phone)
    setPhoneErrors({ phone: error })
    if (error) return

    setSubmitting(true)
    try {
      const code = await requestOtp(phone, role)
      setDemoCode(code)
      setOtpSent(true)
      setOtp('')
      setResendIn(RESEND_SECONDS)
    } catch (err) {
      setServerError(err.message)
    }
    setSubmitting(false)
  }

  // ---------- Phone login: step 2, verify code ----------
  async function handleVerify(e) {
    e.preventDefault()
    setServerError('')
    const error = /^\d{6}$/.test(otp) ? '' : 'Enter the 6-digit code.'
    setPhoneErrors({ otp: error })
    if (error) return

    setSubmitting(true)
    try {
      await verifyOtp(phone, otp, role) // success → user is set → redirect above
    } catch (err) {
      setServerError(err.message)
      setSubmitting(false)
    }
  }

  function changeNumber() {
    setOtpSent(false)
    setOtp('')
    setDemoCode('')
    setServerError('')
  }

  // Fill in a demo account's email (for presenting); the presenter types the password
  function fillDemo(account) {
    setRole(account.role)
    setServerError('')
    setTab('email')
    setEmail(account.email)
    setPassword('')
    setTimeout(() => document.getElementById('login-password')?.focus(), 0)
  }

  const spinner = <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to plan a walk, follow your loved ones, or manage Night Owl.">
      {flash && (
        <Alert variant="success" role="status">
          {flash}
        </Alert>
      )}

      <RolePicker value={role} onChange={setRole} />

      {serverError && (
        <Alert variant="danger" role="alert">
          {serverError}
        </Alert>
      )}

      <Tabs
        activeKey={tab}
        onSelect={(key) => {
          setTab(key)
          setServerError('')
        }}
        className="owl-tabs mb-4"
        fill
      >
        {/* ---------- University Email ---------- */}
        <Tab eventKey="email" title="University Email">
          <form onSubmit={handleEmailLogin} noValidate>
            <div className="mb-3">
              <label htmlFor="login-email" className="form-label">University email</label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                placeholder="name@cuiwah.edu.pk"
                className={`form-control ${emailErrors.email ? 'is-invalid' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(emailErrors.email)}
                aria-describedby="login-email-error"
              />
              <div id="login-email-error" className="invalid-feedback">{emailErrors.email}</div>
            </div>

            <div className="mb-4">
              <label htmlFor="login-password" className="form-label">Password</label>
              <PasswordInput
                id="login-password"
                autoComplete="current-password"
                className={`form-control ${emailErrors.password ? 'is-invalid' : ''}`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(emailErrors.password)}
                aria-describedby="login-password-error"
                error={emailErrors.password}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg w-100" disabled={submitting}>
              {submitting ? <>{spinner}Logging in…</> : 'Log in'}
            </button>
          </form>
        </Tab>

        {/* ---------- Phone + OTP (only when the server allows phone login) ---------- */}
        {config.phoneLogin && (
        <Tab eventKey="phone" title="Phone">
          {role === 'admin' && (
            <Alert variant="warning" className="small">
              For security, admins log in with email and password only.
            </Alert>
          )}
          {!otpSent ? (
            <form onSubmit={handleSendCode} noValidate>
              <div className="mb-4">
                <label htmlFor="login-phone" className="form-label">Mobile number</label>
                <input
                  id="login-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="03XX-XXXXXXX"
                  className={`form-control ${phoneErrors.phone ? 'is-invalid' : ''}`}
                  value={phone}
                  onChange={(e) => setPhone(formatPhone(e.target.value))}
                  aria-invalid={Boolean(phoneErrors.phone)}
                  aria-describedby="login-phone-help login-phone-error"
                />
                <div id="login-phone-help" className="form-text">We'll send a 6-digit code to this number.</div>
                <div id="login-phone-error" className="invalid-feedback">{phoneErrors.phone}</div>
              </div>
              <button type="submit" className="btn btn-primary btn-lg w-100" disabled={submitting}>
                {submitting ? <>{spinner}Sending code…</> : 'Send code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify} noValidate>
              {/* The server only returns the code in demo mode (no SMS service yet) */}
              {demoCode && (
                <Alert variant="info" className="small">
                  Demo mode — no real SMS is sent. Your code is <strong className="fs-6">{demoCode}</strong>
                </Alert>
              )}
              <p className="mb-3">
                Code sent to <strong>{phone}</strong>.{' '}
                <button type="button" className="btn btn-link p-0 align-baseline" onClick={changeNumber}>
                  Change number
                </button>
              </p>
              <div className="mb-3">
                <label htmlFor="login-otp" className="form-label">6-digit code</label>
                <input
                  id="login-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength="6"
                  className={`form-control form-control-lg otp-input ${phoneErrors.otp ? 'is-invalid' : ''}`}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  aria-invalid={Boolean(phoneErrors.otp)}
                  aria-describedby="login-otp-error"
                  autoFocus
                />
                <div id="login-otp-error" className="invalid-feedback">{phoneErrors.otp}</div>
              </div>
              <button type="submit" className="btn btn-primary btn-lg w-100 mb-2" disabled={submitting}>
                {submitting ? <>{spinner}Verifying…</> : 'Verify & log in'}
              </button>
              <button
                type="button"
                className="btn btn-link w-100"
                onClick={handleSendCode}
                disabled={resendIn > 0 || submitting}
              >
                {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
              </button>
            </form>
          )}
        </Tab>
        )}
      </Tabs>

      <p className="text-center mt-4 mb-3">
        New to Night Owl? <Link to="/register">Create an account</Link>
      </p>

      {/* ---------- Demo accounts — sent by the server only in demo mode, never the admin ---------- */}
      {config.demoAccounts.length > 0 && (
      <details className="demo-box">
        <summary>Demo accounts</summary>
        <p className="small text-muted-owl mt-2 mb-1">Passwords are set privately on the server (server/.env).</p>
        <ul className="list-unstyled mb-0">
          {config.demoAccounts.map((a) => (
            <li key={a.email} className="d-flex justify-content-between align-items-center gap-2 py-1">
              <span className="small">
                <strong>{ROLE_NAMES[a.role]}</strong> · {a.email}
              </span>
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => fillDemo(a)}>
                Use
              </button>
            </li>
          ))}
        </ul>
      </details>
      )}
    </AuthLayout>
  )
}

export default Login
