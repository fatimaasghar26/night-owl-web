// TrustedCircle.jsx — the people who get my alerts (SOS, overdue).
// If someone here has a Night Owl GUARDIAN account with the same email, they are
// "linked" and can follow my walks live on their dashboard.
import { useState, useEffect } from 'react'
import { Alert, Spinner } from 'react-bootstrap'
import { getMyContacts, addContact, removeContact } from '../../services/dataService'
import Icon from '../../components/Icon'

const EMPTY = { name: '', phone: '', email: '', relation: '' }

function TrustedCircle() {
  const [contacts, setContacts] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({}) // field errors sent back by the server
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getMyContacts().then(setContacts).catch((err) => setMessage(err.message))
  }, [])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function handleAdd(e) {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setMessage('')
    try {
      const contact = await addContact(form)
      setContacts([...contacts, contact])
      setForm(EMPTY)
    } catch (err) {
      setErrors(err.fields || {})
      if (!err.fields) setMessage(err.message)
    }
    setSaving(false)
  }

  async function handleRemove(id) {
    try {
      await removeContact(id)
      setContacts(contacts.filter((c) => c.id !== id))
    } catch (err) {
      setMessage(err.message)
    }
  }

  // One text input with its label and error message
  const field = (name, label, props = {}) => (
    <div className="col-12 col-sm-6">
      <label htmlFor={`tc-${name}`} className="form-label small mb-1">{label}</label>
      <input
        id={`tc-${name}`}
        name={name}
        value={form[name]}
        onChange={handleChange}
        className={`form-control form-control-sm ${errors[name] ? 'is-invalid' : ''}`}
        {...props}
      />
      <div className="invalid-feedback">{errors[name]}</div>
    </div>
  )

  return (
    <section className="card shadow-sm" aria-labelledby="tc-title">
      <div className="card-body">
        <h2 id="tc-title" className="h5 d-flex align-items-center gap-2">
          <Icon name="heart" size={20} /> My trusted circle
        </h2>
        <p className="small text-muted-owl">SOS emails those with an email address. Linked guardians also see SOS and late-arrival alerts.</p>

        {message && <Alert variant="danger">{message}</Alert>}

        {contacts.length === 0 ? (
          <p className="small">No one yet — add at least one person before you walk.</p>
        ) : (
          <ul className="list-unstyled mb-3">
            {contacts.map((c) => (
              <li key={c.id} className="d-flex justify-content-between align-items-center border-bottom py-2">
                <span>
                  <strong>{c.name}</strong> <span className="text-muted-owl">· {c.relation}</span>
                  <br />
                  <small>
                    {c.phone}
                    {c.linkedUid ? ' · follows you on Night Owl' : ''}
                  </small>
                </span>
                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleRemove(c.id)}>
                  Remove <span className="visually-hidden">{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleAdd} noValidate>
          <div className="row g-2">
            {field('name', 'Name', { autoComplete: 'off' })}
            {field('relation', 'Relation', { placeholder: 'e.g. Mother' })}
            {field('phone', 'Phone', { inputMode: 'tel', placeholder: '0300-1234567' })}
            {field('email', 'Email (optional)', { type: 'email', placeholder: 'to link their guardian account' })}
            <div className="col-12">
              <button type="submit" className="btn btn-outline-primary btn-sm" disabled={saving}>
                {saving && <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />}
                Add to my circle
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  )
}

export default TrustedCircle
