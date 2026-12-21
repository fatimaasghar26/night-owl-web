// Contact.jsx — feedback form with full client-side validation.
// Flow: user types → we validate on blur and on submit → save to MongoDB via dataService (POST /api/feedback) → show success.
import { useState, useRef, useEffect } from 'react'
import { Alert, Spinner } from 'react-bootstrap'
import PageHeader from '../../components/PageHeader'
import Icon from '../../components/Icon'
import { submitFeedback } from '../../services/dataService'
import { validateName, validateEmail, validateRequired } from '../../utils/validation'

const SUBJECTS = ['General feedback', 'Report a problem', 'Partnership with my university', 'Other']
const RATING_LABELS = ['Very poor', 'Poor', 'Okay', 'Good', 'Excellent']

const EMPTY_FORM = { name: '', email: '', subject: '', message: '', rating: 0 }

// Check every field and return an object of error messages
function validate(form) {
  return {
    name: validateName(form.name),
    email: validateEmail(form.email),
    subject: form.subject ? '' : 'Please choose a subject.',
    message: validateRequired(form.message, 'a message', 20),
    rating: form.rating ? '' : 'Please rate Night Owl from 1 to 5 stars.',
  }
}

function Contact() {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({}) // which fields the user has visited
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [sendError, setSendError] = useState('') // e.g. server unreachable
  const successRef = useRef(null) // points at the success message box

  // When the success message appears, move focus to it:
  // the page scrolls to it and screen readers read it out
  useEffect(() => {
    if (success) successRef.current?.focus()
  }, [success])

  // One change handler for every input, using the input's "name"
  function handleChange(e) {
    const { name, value } = e.target
    const updated = { ...form, [name]: name === 'rating' ? Number(value) : value }
    setForm(updated)
    // once a field has been touched, re-check it live as the user types
    if (touched[name]) setErrors(validate(updated))
  }

  function handleBlur(e) {
    setTouched({ ...touched, [e.target.name]: true })
    setErrors(validate(form))
  }

  async function handleSubmit(e) {
    e.preventDefault() // stop the browser reloading the page
    const newErrors = validate(form)
    setErrors(newErrors)
    setTouched({ name: true, email: true, subject: true, message: true, rating: true })

    const hasErrors = Object.values(newErrors).some(Boolean)
    if (hasErrors) {
      // move keyboard focus to the first field with an error
      const firstBad = Object.keys(newErrors).find((key) => newErrors[key])
      document.getElementById(`contact-${firstBad}`)?.focus()
      return
    }

    setSubmitting(true)
    setSendError('')
    try {
      await submitFeedback(form) // saved in MongoDB (collection "feedback")
      setSuccess(true)
      setForm(EMPTY_FORM)
      setTouched({})
      setErrors({})
    } catch (err) {
      // Show the server's per-field messages under the inputs, plus a banner
      if (err.fields) {
        setErrors((prev) => ({ ...prev, ...err.fields }))
        setTouched({ name: true, email: true, subject: true, message: true, rating: true })
      }
      setSendError(err.message)
    }
    setSubmitting(false)
  }

  // Show an error only after the field was touched
  const showError = (field) => touched[field] && errors[field]

  return (
    <>
      <PageHeader title="Contact & Feedback" subtitle="Tell us what you think — it helps us make Night Owl safer." />

      <section className="container py-5">
        <div className="row g-4">
          {/* ---------- Form ---------- */}
          <div className="col-12 col-lg-8">
            <div className="owl-card">
              {sendError && (
                <Alert variant="danger" dismissible onClose={() => setSendError('')} role="alert">
                  {sendError}
                </Alert>
              )}
              {success && (
                <Alert
                  ref={successRef}
                  tabIndex="-1"
                  role="status"
                  variant="success"
                  dismissible
                  onClose={() => setSuccess(false)}
                  className="d-flex gap-2"
                >
                  <Icon name="check" size={22} />
                  <div>
                    <strong>Thank you!</strong> Your feedback has been sent. We read every message.
                  </div>
                </Alert>
              )}

              <form onSubmit={handleSubmit} noValidate aria-describedby="form-note">
                <p id="form-note" className="text-muted-owl small">All fields are required.</p>

                <div className="row g-3">
                  {/* Name */}
                  <div className="col-12 col-md-6">
                    <label htmlFor="contact-name" className="form-label">Full name</label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      className={`form-control ${showError('name') ? 'is-invalid' : ''}`}
                      value={form.name}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(showError('name'))}
                      aria-describedby="contact-name-error"
                    />
                    <div id="contact-name-error" className="invalid-feedback">{errors.name}</div>
                  </div>

                  {/* Email */}
                  <div className="col-12 col-md-6">
                    <label htmlFor="contact-email" className="form-label">Email</label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      className={`form-control ${showError('email') ? 'is-invalid' : ''}`}
                      value={form.email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(showError('email'))}
                      aria-describedby="contact-email-error"
                    />
                    <div id="contact-email-error" className="invalid-feedback">{errors.email}</div>
                  </div>

                  {/* Subject */}
                  <div className="col-12">
                    <label htmlFor="contact-subject" className="form-label">Subject</label>
                    <select
                      id="contact-subject"
                      name="subject"
                      className={`form-select ${showError('subject') ? 'is-invalid' : ''}`}
                      value={form.subject}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(showError('subject'))}
                      aria-describedby="contact-subject-error"
                    >
                      <option value="">Choose a subject…</option>
                      {SUBJECTS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <div id="contact-subject-error" className="invalid-feedback">{errors.subject}</div>
                  </div>

                  {/* Message */}
                  <div className="col-12">
                    <label htmlFor="contact-message" className="form-label">Message</label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows="5"
                      maxLength="1000"
                      className={`form-control ${showError('message') ? 'is-invalid' : ''}`}
                      value={form.message}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(showError('message'))}
                      aria-describedby="contact-message-error contact-message-count"
                    />
                    <div className="d-flex justify-content-between">
                      <div id="contact-message-error" className="invalid-feedback d-block">
                        {showError('message') ? errors.message : ''}
                      </div>
                      <small id="contact-message-count" className="text-muted-owl ms-2 text-nowrap">
                        {form.message.length}/1000
                      </small>
                    </div>
                  </div>

                  {/* Rating: 5 radio buttons styled as stars (keyboard: Tab, then arrow keys) */}
                  <fieldset className="col-12" aria-describedby="contact-rating-error">
                    <legend id="contact-rating" tabIndex="-1" className="form-label fs-6 mb-1">
                      How would you rate Night Owl?
                    </legend>
                    <div className="rating-group" onBlur={handleBlur}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span key={star}>
                          <input
                            type="radio"
                            id={`rating-${star}`}
                            name="rating"
                            value={star}
                            checked={form.rating === star}
                            onChange={handleChange}
                          />
                          <label
                            htmlFor={`rating-${star}`}
                            className={star <= form.rating ? 'filled' : ''}
                            title={RATING_LABELS[star - 1]}
                          >
                            <Icon name="star" size={30} />
                            <span className="visually-hidden">
                              {star} star{star > 1 ? 's' : ''} — {RATING_LABELS[star - 1]}
                            </span>
                          </label>
                        </span>
                      ))}
                      {form.rating > 0 && (
                        <span className="align-self-center ms-2 text-muted-owl">{RATING_LABELS[form.rating - 1]}</span>
                      )}
                    </div>
                    {showError('rating') && (
                      <div id="contact-rating-error" className="invalid-feedback d-block">{errors.rating}</div>
                    )}
                  </fieldset>

                  <div className="col-12">
                    <button type="submit" className="btn btn-primary btn-lg px-4" disabled={submitting}>
                      {submitting ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
                          Sending…
                        </>
                      ) : (
                        'Send feedback'
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>

          {/* ---------- Contact info ---------- */}
          <div className="col-12 col-lg-4">
            <div className="owl-card mb-4">
              <h2 className="h5 d-flex align-items-center gap-2">
                <Icon name="mail" size={22} /> Other ways to reach us
              </h2>
              <p className="mb-1">Department of Computer Science</p>
              <p className="mb-1">COMSATS University Islamabad, Wah Campus</p>
              <p className="mb-0">G.T. Road, Wah Cantt, Pakistan</p>
            </div>
            <div className="owl-card helpline-card">
              <h2 className="h5">In danger right now?</h2>
              <p className="text-muted-owl">Don't use this form — call for help.</p>
              <div className="d-grid gap-2">
                <a href="tel:15" className="btn btn-danger">Call Police 15</a>
                <a href="tel:1122" className="btn btn-outline-danger">Call Rescue 1122</a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default Contact
