// Profile.jsx — "My profile" for any logged-in user (guardian or admin).
// Sections:
//   1. Summary card  — who I am (read-only details from verification)
//   2. Personal details — edit name, phone, organization
//   3. Change password — current + new + confirm (with Show/Hide)
//   4. Notifications — my alert preferences (switches)
//   5. Delete account — permanent, needs my password + typing DELETE
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Modal, Spinner, Form } from 'react-bootstrap'
import { useAuth } from '../hooks/useAuth'
import { dashboardPath } from '../services/authService'
import PageHeader from '../components/PageHeader'
import PasswordInput from '../components/PasswordInput'
import StatusBadge from '../components/StatusBadge'
import Icon from '../components/Icon'
import {
  validateName,
  validatePhone,
  formatPhone,
  validatePassword,
  validateConfirm,
} from '../utils/validation'
import { formatDate, initials } from '../utils/format'

// Default notification choices for users who never changed them
const DEFAULT_SETTINGS = { sosEmail: true, sosSms: true, overdueAlerts: true, weeklySummary: false }

const SETTINGS_LABELS = [
  ['sosEmail', 'Email me immediately when someone I follow presses SOS'],
  ['sosSms', 'Send me an SMS for SOS alerts'],
  ['overdueAlerts', "Alert me when someone hasn't confirmed arrival in time"],
  ['weeklySummary', 'Send me a weekly summary of walks'],
]

const spinner = <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />

// ======================================================================
// 2. Personal details
// ======================================================================
function DetailsForm({ user, onSave }) {
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', organization: user.organization || '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  const changed =
    form.name !== user.name || form.phone !== (user.phone || '') || form.organization !== (user.organization || '')

  function handleChange(e) {
    const { name, value } = e.target
    setForm({ ...form, [name]: name === 'phone' ? formatPhone(value) : value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const newErrors = {
      name: validateName(form.name),
      phone: form.phone ? validatePhone(form.phone) : '', // phone is optional
    }
    setErrors(newErrors)
    if (newErrors.name || newErrors.phone) return

    setSaving(true)
    try {
      await onSave(form)
      setMessage({ type: 'success', text: 'Your details have been saved.' })
    } catch (err) {
      setMessage({ type: 'danger', text: err.message })
    }
    setSaving(false)
  }

  const field = (name) => ({
    id: `pf-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    className: `form-control ${errors[name] ? 'is-invalid' : ''}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': `pf-${name}-error`,
  })

  return (
    <section className="owl-card mb-4" aria-labelledby="details-title">
      <h2 id="details-title" className="h5 mb-3">Personal details</h2>
      {message.text && (
        <Alert variant={message.type} dismissible onClose={() => setMessage({ type: '', text: '' })} role="status">
          {message.text}
        </Alert>
      )}
      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label htmlFor="pf-name" className="form-label">Full name</label>
            <input type="text" autoComplete="name" {...field('name')} />
            <div id="pf-name-error" className="invalid-feedback">{errors.name}</div>
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="pf-email" className="form-label">Email</label>
            <input id="pf-email" type="email" className="form-control" value={user.email} readOnly aria-describedby="pf-email-help" />
            <div id="pf-email-help" className="form-text">Your login email can't be changed.</div>
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="pf-phone" className="form-label">Phone <span className="text-muted-owl">(optional)</span></label>
            <input type="tel" inputMode="numeric" placeholder="03XX-XXXXXXX" autoComplete="tel" {...field('phone')} aria-describedby="pf-phone-help pf-phone-error" />
            <div id="pf-phone-help" className="form-text">Add a number to log in with a phone OTP.</div>
            <div id="pf-phone-error" className="invalid-feedback">{errors.phone}</div>
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="pf-organization" className="form-label">Organization</label>
            <input type="text" placeholder="e.g. COMSATS Wah" {...field('organization')} />
            <div id="pf-organization-error" className="invalid-feedback">{errors.organization}</div>
          </div>
          <div className="col-12">
            <button type="submit" className="btn btn-primary" disabled={!changed || saving}>
              {saving && spinner}
              Save details
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}

// ======================================================================
// 3. Change password
// ======================================================================
const EMPTY_PW = { current: '', next: '', confirm: '' }

function PasswordForm({ onChange }) {
  const [form, setForm] = useState(EMPTY_PW)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  async function handleSubmit(e) {
    e.preventDefault()
    const newErrors = {
      current: form.current ? '' : 'Please enter your current password.',
      next:
        validatePassword(form.next) ||
        (form.next && form.next === form.current ? 'Choose a password different from your current one.' : ''),
      confirm: validateConfirm(form.next, form.confirm),
    }
    setErrors(newErrors)
    if (Object.values(newErrors).some(Boolean)) return

    setSaving(true)
    try {
      await onChange(form.current, form.next)
      setForm(EMPTY_PW)
      setMessage({ type: 'success', text: 'Your password has been changed.' })
    } catch (err) {
      setErrors({ current: err.message }) // wrong current password → show it on that field
      setMessage({ type: '', text: '' })
    }
    setSaving(false)
  }

  const field = (name, autoComplete) => ({
    id: `pw-${name}`,
    name,
    autoComplete,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
    className: `form-control ${errors[name] ? 'is-invalid' : ''}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': `pw-${name}-error`,
    error: errors[name],
  })

  return (
    <section className="owl-card mb-4" aria-labelledby="password-title">
      <h2 id="password-title" className="h5 mb-3">Change password</h2>
      {message.text && (
        <Alert variant={message.type} dismissible onClose={() => setMessage({ type: '', text: '' })} role="status">
          {message.text}
        </Alert>
      )}
      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-3">
          <div className="col-12 col-md-4">
            <label htmlFor="pw-current" className="form-label">Current password</label>
            <PasswordInput {...field('current', 'current-password')} />
          </div>
          <div className="col-12 col-md-4">
            <label htmlFor="pw-next" className="form-label">New password</label>
            <PasswordInput {...field('next', 'new-password')} />
          </div>
          <div className="col-12 col-md-4">
            <label htmlFor="pw-confirm" className="form-label">Confirm new password</label>
            <PasswordInput {...field('confirm', 'new-password')} />
          </div>
          <div className="col-12">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving && spinner}
              Change password
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}

// ======================================================================
// 4. Notification settings (saved as soon as a switch changes)
// ======================================================================
function SettingsForm({ user, onSave }) {
  const settings = { ...DEFAULT_SETTINGS, ...user.settings }
  const [savingKey, setSavingKey] = useState('')
  const [saved, setSaved] = useState(false)

  async function toggle(key) {
    setSavingKey(key)
    setSaved(false)
    await onSave({ ...settings, [key]: !settings[key] })
    setSavingKey('')
    setSaved(true)
  }

  return (
    <section className="owl-card mb-4" aria-labelledby="settings-title">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 id="settings-title" className="h5 mb-0">Notifications</h2>
        <small className="text-muted-owl" role="status">{saved ? 'Saved' : ''}</small>
      </div>
      {SETTINGS_LABELS.map(([key, label]) => (
        <Form.Check
          key={key}
          type="switch"
          id={`set-${key}`}
          className="mb-2"
          label={label}
          checked={settings[key]}
          disabled={savingKey === key}
          onChange={() => toggle(key)}
        />
      ))}
      <p className="small text-muted-owl mb-0 mt-2">
        These are saved with your account. Real emails and SMS will be sent once the backend is connected.
      </p>
    </section>
  )
}

// ======================================================================
// 5. Delete account
// ======================================================================
function DeleteAccount({ onDelete }) {
  const [show, setShow] = useState(false)
  const [password, setPassword] = useState('')
  const [typed, setTyped] = useState('')
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  function close() {
    setShow(false)
    setPassword('')
    setTyped('')
    setError('')
  }

  async function handleDelete(e) {
    e.preventDefault()
    setDeleting(true)
    setError('')
    try {
      await onDelete(password) // on success we're logged out and leave this page
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  return (
    <section className="owl-card danger-zone" aria-labelledby="delete-title">
      <h2 id="delete-title" className="h5 text-danger d-flex align-items-center gap-2">
        <Icon name="alert" size={20} /> Delete account
      </h2>
      <p className="mb-3">
        This permanently deletes your Night Owl account and your login. People who added you to their trusted circle
        will keep your phone number, but you will no longer see their walks or alerts. <strong>This cannot be undone.</strong>
      </p>
      <button type="button" className="btn btn-outline-danger" onClick={() => setShow(true)}>
        Delete my account
      </button>

      <Modal show={show} onHide={close} centered>
        <form onSubmit={handleDelete} noValidate>
          <Modal.Header closeButton>
            <Modal.Title as="h2" className="h5">Delete your account?</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {error && <Alert variant="danger" role="alert">{error}</Alert>}
            <p>This cannot be undone. To confirm, enter your password and type <strong>DELETE</strong>.</p>
            <label htmlFor="del-password" className="form-label">Password</label>
            <div className="mb-3">
              <PasswordInput
                id="del-password"
                autoComplete="current-password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby="del-password-error"
              />
            </div>
            <label htmlFor="del-confirm" className="form-label">Type DELETE to confirm</label>
            <input
              id="del-confirm"
              type="text"
              className="form-control"
              autoComplete="off"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
          </Modal.Body>
          <Modal.Footer>
            <button type="button" className="btn btn-outline-primary" onClick={close} disabled={deleting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-danger" disabled={!password || typed !== 'DELETE' || deleting}>
              {deleting && spinner}
              Delete my account
            </button>
          </Modal.Footer>
        </form>
      </Modal>
    </section>
  )
}

// ======================================================================
// The page
// ======================================================================
function Profile() {
  const { user, updateProfile, updateSettings, changePassword, deleteAccount } = useAuth()
  const status = user.blocked ? 'blocked' : user.verified ? 'verified' : 'unverified'

  return (
    <>
      <PageHeader title="My profile" subtitle="Your details, password, notifications and account." />

      <div className="container py-5">
        <div className="row g-4">
          {/* ---------- 1. Summary ---------- */}
          <div className="col-12 col-lg-4">
            <section className="owl-card profile-summary text-center" aria-label="Account summary">
              <div className="profile-avatar mx-auto mb-3" aria-hidden="true">{initials(user.name)}</div>
              <h2 className="h4 mb-1">{user.name}</h2>
              <p className="text-muted-owl mb-2 text-capitalize">{user.role}</p>
              <StatusBadge status={status} />
              <dl className="person-details text-start mt-4 mb-4">
                <dt>Email</dt>
                <dd className="text-break">{user.email}</dd>
                <dt>Phone</dt>
                <dd>{user.phone || '—'}</dd>
                <dt>Gender</dt>
                <dd className="text-capitalize">{user.gender}</dd>
                <dt>CNIC</dt>
                <dd>•••••-••••{user.cnicLast4.slice(0, 3)}-{user.cnicLast4.slice(3)}</dd>
                <dt>Verified via</dt>
                <dd>{user.verifiedVia === 'phone' ? 'Phone OTP' : user.email.endsWith('.edu.pk') ? 'University email' : 'Email'}</dd>
                <dt>Member since</dt>
                <dd>{formatDate(user.createdAt)}</dd>
              </dl>
              <p className="small text-muted-owl">
                Gender and CNIC come from identity verification and can't be edited. Only the last 4 CNIC digits are stored.
              </p>
              <Link to={dashboardPath(user.role)} className="btn btn-outline-primary w-100">
                Back to my dashboard
              </Link>
            </section>
          </div>

          {/* ---------- 2–5 ---------- */}
          <div className="col-12 col-lg-8">
            <DetailsForm user={user} onSave={updateProfile} />
            <PasswordForm onChange={changePassword} />
            <SettingsForm user={user} onSave={updateSettings} />
            <DeleteAccount onDelete={deleteAccount} />
          </div>
        </div>
      </div>
    </>
  )
}

export default Profile
