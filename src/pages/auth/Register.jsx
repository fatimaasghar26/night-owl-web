// Register.jsx — create a Walker or Guardian account.
// Fields: role, name, email (walkers: university .edu.pk; guardians: any email), password + confirm, CNIC.
// The CNIC formats itself (12345-1234567-1); the last digit shows the detected gender,
// which the user must confirm. Only the last 4 CNIC digits are saved.
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Alert, Spinner } from 'react-bootstrap'
import AuthLayout from '../../components/AuthLayout'
import Icon from '../../components/Icon'
import PasswordInput from '../../components/PasswordInput'
import RolePicker from '../../components/RolePicker'
import { useAuth } from '../../hooks/useAuth'
import { dashboardPath } from '../../services/authService'
import {
  validateName,
  validateAccountEmail,
  validatePassword,
  validateConfirm,
  validateCnic,
  formatCnic,
  genderFromCnic,
} from '../../utils/validation'

const EMPTY = { role: 'user', name: '', email: '', password: '', confirm: '', cnic: '', genderConfirmed: false }

function validate(form) {
  const cnicError = validateCnic(form.cnic)
  return {
    name: validateName(form.name),
    email: validateAccountEmail(form.email, form.role),
    password: validatePassword(form.password),
    confirm: validateConfirm(form.password, form.confirm),
    cnic: cnicError,
    // the checkbox only matters once a valid CNIC shows a gender
    genderConfirmed: !cnicError && !form.genderConfirmed ? 'Please confirm the detected gender.' : '',
  }
}

// Simple strength meter: 0–4 points
function passwordStrength(pw) {
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++
  if (/\d/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  return score
}
const STRENGTH = [
  { label: 'Too weak', className: 'bg-danger', width: '15%' },
  { label: 'Weak', className: 'bg-danger', width: '30%' },
  { label: 'Fair', className: 'bg-warning', width: '55%' },
  { label: 'Good', className: 'bg-success', width: '80%' },
  { label: 'Strong', className: 'bg-success', width: '100%' },
]

function Register() {
  const { user, register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={dashboardPath(user.role)} replace />

  const gender = genderFromCnic(form.cnic) // 'female' | 'male' | null

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    let newValue = type === 'checkbox' ? checked : value
    if (name === 'cnic') newValue = formatCnic(value)

    const updated = { ...form, [name]: newValue }
    // if the CNIC (and so the gender) changes, the user must confirm again
    if (name === 'cnic' && genderFromCnic(newValue) !== gender) updated.genderConfirmed = false

    setForm(updated)
    if (touched[name] || type === 'checkbox') setErrors(validate(updated))
  }

  function handleBlur(e) {
    setTouched({ ...touched, [e.target.name]: true })
    setErrors(validate(form))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError('')
    const newErrors = validate(form)
    setErrors(newErrors)
    setTouched(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, true])))

    const firstBad = Object.keys(newErrors).find((k) => newErrors[k])
    if (firstBad) {
      document.getElementById(`reg-${firstBad}`)?.focus()
      return
    }

    setSubmitting(true)
    try {
      const newUser = await register(form)
      navigate(dashboardPath(newUser.role), { replace: true })
    } catch (err) {
      setServerError(err.message)
      setSubmitting(false)
    }
  }

  const showError = (field) => touched[field] && errors[field]
  const strength = passwordStrength(form.password)

  // Builds the props every text input needs (keeps the JSX below short)
  const fieldProps = (name) => ({
    id: `reg-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    onBlur: handleBlur,
    className: `form-control ${showError(name) ? 'is-invalid' : ''}`,
    'aria-invalid': Boolean(showError(name)),
    'aria-describedby': `reg-${name}-error`,
  })

  return (
    <AuthLayout
      title="Create your Night Owl account"
      subtitle="Walkers plan walks and get matched with a partner. Guardians follow the walkers who add them."
    >
      {serverError && (
        <Alert variant="danger" role="alert">
          {serverError} {serverError.includes('log in') && <Link to="/login">Go to login</Link>}
        </Alert>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <RolePicker
          label="I want to join as"
          withAdmin={false}
          value={form.role}
          onChange={(role) => {
            const updated = { ...form, role }
            setForm(updated)
            // the email rule depends on the role, so check the email again
            if (touched.email) setErrors(validate(updated))
          }}
        />
        <div className="row g-3">
          <div className="col-12">
            <label htmlFor="reg-name" className="form-label">Full name</label>
            <input type="text" autoComplete="name" {...fieldProps('name')} />
            <div id="reg-name-error" className="invalid-feedback">{errors.name}</div>
          </div>

          <div className="col-12">
            <label htmlFor="reg-email" className="form-label">{form.role === 'user' ? 'University email' : 'Email'}</label>
            <input type="email" autoComplete="email" placeholder={form.role === 'user' ? 'name@cuiwah.edu.pk' : 'name@example.com'} {...fieldProps('email')} />
            <div className="form-text">
              {form.role === 'user'
                ? 'Walkers need a university email ending with .edu.pk.'
                : 'Any email you can open. We send a verification link to it.'}
            </div>
            <div id="reg-email-error" className="invalid-feedback">{errors.email}</div>
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="reg-password" className="form-label">Password</label>
            <PasswordInput autoComplete="new-password" {...fieldProps('password')} error={errors.password} />
            {form.password && (
              <div className="mt-2" aria-live="polite">
                <div className="progress" style={{ height: 6 }} aria-hidden="true">
                  <div className={`progress-bar ${STRENGTH[strength].className}`} style={{ width: STRENGTH[strength].width }} />
                </div>
                <small className="text-muted-owl">Strength: {STRENGTH[strength].label}</small>
              </div>
            )}
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="reg-confirm" className="form-label">Confirm password</label>
            <PasswordInput autoComplete="new-password" {...fieldProps('confirm')} error={errors.confirm} />
          </div>

          {/* ---------- CNIC + gender ---------- */}
          <div className="col-12">
            <label htmlFor="reg-cnic" className="form-label">CNIC number</label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="12345-1234567-1"
              maxLength="15"
              {...fieldProps('cnic')}
              aria-describedby="reg-cnic-help reg-cnic-error"
            />
            <div id="reg-cnic-help" className="form-text d-flex gap-1">
              <Icon name="shield" size={16} />
              For your privacy we only store the last 4 digits.
            </div>
            <div id="reg-cnic-error" className="invalid-feedback">{errors.cnic}</div>
          </div>

          {gender && !validateCnic(form.cnic) && (
            <div className="col-12">
              <div className="gender-box">
                <p className="mb-2">
                  Detected gender from your CNIC:{' '}
                  <span className={`badge fs-6 ${gender === 'female' ? 'bg-primary' : 'bg-secondary'}`}>
                    {gender === 'female' ? 'Female' : 'Male'}
                  </span>
                </p>
                <p className="small text-muted-owl mb-2">
                  Night Owl matches women only with women and men only with men.
                </p>
                <div className="form-check">
                  <input
                    id="reg-genderConfirmed"
                    name="genderConfirmed"
                    type="checkbox"
                    className={`form-check-input ${showError('genderConfirmed') ? 'is-invalid' : ''}`}
                    checked={form.genderConfirmed}
                    onChange={handleChange}
                    aria-describedby="reg-genderConfirmed-error"
                  />
                  <label htmlFor="reg-genderConfirmed" className="form-check-label">
                    I confirm my gender is {gender}.
                  </label>
                  <div id="reg-genderConfirmed-error" className="invalid-feedback">{errors.genderConfirmed}</div>
                </div>
              </div>
            </div>
          )}

          <div className="col-12">
            <button type="submit" className="btn btn-primary btn-lg w-100" disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
                  Creating account…
                </>
              ) : (
                'Create account'
              )}
            </button>
          </div>
        </div>
      </form>

      <p className="text-center mt-4 mb-0">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  )
}

export default Register
