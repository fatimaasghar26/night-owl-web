// UserFormModal.jsx — one form used for both "Add user" and "Edit user".
// If `user` is given we're editing, otherwise creating.
// Fields match the Firebase "users" document exactly.
import { useState } from 'react'
import { Modal, Spinner, Alert } from 'react-bootstrap'
import { validateName, validateEmail, validatePhone, validatePassword, formatPhone } from '../../utils/validation'
import PasswordInput from '../../components/PasswordInput'

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  organization: '',
  gender: 'female',
  cnicLast4: '',
  role: 'user',
  verified: false,
  verifiedVia: 'email',
  password: '', // only for NEW users: a starting password the admin gives them
}

function validate(form, editing) {
  let cnic = ''
  if (!/^\d{4}$/.test(form.cnicLast4)) cnic = 'Enter exactly 4 digits.'
  // The same rule as registration: last CNIC digit even = female, odd = male
  else if ((Number(form.cnicLast4[3]) % 2 === 0 ? 'female' : 'male') !== form.gender)
    cnic = `The last digit must be ${form.gender === 'female' ? 'even' : 'odd'} for a ${form.gender} user.`

  return {
    name: validateName(form.name),
    email: validateEmail(form.email),
    phone: validatePhone(form.phone),
    organization: form.organization.trim() ? '' : 'Please enter an organization.',
    cnicLast4: cnic,
    password: editing ? '' : validatePassword(form.password),
  }
}

function UserFormModal({ show, user, onSave, onClose }) {
  const editing = Boolean(user)
  // Fill the form from the user being edited (the parent gives this component a new
  // `key` each time it opens, so this starting value is always fresh)
  const [form, setForm] = useState(() => (user ? { ...EMPTY, ...user } : EMPTY))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    let newValue = type === 'checkbox' ? checked : value
    if (name === 'phone') newValue = formatPhone(value)
    if (name === 'cnicLast4') newValue = value.replace(/\D/g, '').slice(0, 4)
    setForm({ ...form, [name]: newValue })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const newErrors = validate(form, editing)
    setErrors(newErrors)
    const firstBad = Object.keys(newErrors).find((k) => newErrors[k])
    if (firstBad) {
      document.getElementById(`uf-${firstBad}`)?.focus()
      return
    }
    setSaving(true)
    setServerError('')
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        organization: form.organization.trim(),
      })
      // success → the parent closes this form
    } catch (err) {
      // The server's per-field messages go under the matching inputs,
      // e.g. { email: 'That email is already in use.' }
      if (err.fields) setErrors((prev) => ({ ...prev, ...err.fields }))
      setServerError(err.message)
      setSaving(false)
    }
  }

  // Common props for text inputs
  const field = (name) => ({
    id: `uf-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    className: `form-control ${errors[name] ? 'is-invalid' : ''}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': `uf-${name}-error`,
  })
  const error = (name) => (
    <div id={`uf-${name}-error`} className="invalid-feedback">
      {errors[name]}
    </div>
  )

  return (
    <Modal show={show} onHide={onClose} centered size="lg">
      <form onSubmit={handleSubmit} noValidate>
        <Modal.Header closeButton>
          <Modal.Title as="h2" className="h5">{editing ? `Edit ${user.name}` : 'Add a new user'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {serverError && (
            <Alert variant="danger" role="alert">
              {serverError}
            </Alert>
          )}
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label htmlFor="uf-name" className="form-label">Full name</label>
              <input type="text" {...field('name')} />
              {error('name')}
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="uf-email" className="form-label">Email</label>
              <input type="email" {...field('email')} />
              {error('email')}
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="uf-phone" className="form-label">Phone</label>
              <input type="tel" placeholder="03XX-XXXXXXX" {...field('phone')} />
              {error('phone')}
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="uf-organization" className="form-label">Organization</label>
              <input type="text" placeholder="e.g. COMSATS Wah" {...field('organization')} />
              {error('organization')}
            </div>
            {!editing && (
              <div className="col-12">
                <label htmlFor="uf-password" className="form-label">Starting password</label>
                <PasswordInput autoComplete="new-password" {...field('password')} error={errors.password} />
                <div className="form-text">Give this to the person; they can change it in their profile.</div>
              </div>
            )}
            <div className="col-6 col-md-4">
              <label htmlFor="uf-gender" className="form-label">Gender</label>
              <select id="uf-gender" name="gender" className="form-select" value={form.gender} onChange={handleChange}>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>
            <div className="col-6 col-md-4">
              <label htmlFor="uf-cnicLast4" className="form-label">CNIC last 4 digits</label>
              <input type="text" inputMode="numeric" {...field('cnicLast4')} />
              {error('cnicLast4')}
            </div>
            <div className="col-6 col-md-4">
              <label htmlFor="uf-role" className="form-label">Role</label>
              <select id="uf-role" name="role" className="form-select" value={form.role} onChange={handleChange}>
                <option value="user">User (walker)</option>
                <option value="guardian">Guardian</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="col-6 col-md-4">
              <label htmlFor="uf-verifiedVia" className="form-label">Verified via</label>
              <select id="uf-verifiedVia" name="verifiedVia" className="form-select" value={form.verifiedVia} onChange={handleChange}>
                <option value="email">University email</option>
                <option value="phone">Phone OTP</option>
              </select>
            </div>
            <div className="col-12 col-md-8 d-flex align-items-end">
              <div className="form-check form-switch mb-2">
                <input
                  id="uf-verified"
                  name="verified"
                  type="checkbox"
                  className="form-check-input"
                  checked={form.verified}
                  onChange={handleChange}
                />
                <label htmlFor="uf-verified" className="form-check-label">Identity verified</label>
              </div>
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button type="button" className="btn btn-outline-primary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />}
            {editing ? 'Save changes' : 'Add user'}
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  )
}

export default UserFormModal
