// SosCalls.jsx — "Call" buttons for the trusted circle, shown during an SOS.
// Contacts are loaded as soon as the walk screen opens, so the buttons are
// still there if the connection drops later.
import { useState, useEffect } from 'react'
import { getMyContacts } from '../../services/dataService'

function SosCalls({ show, failed }) {
  const [contacts, setContacts] = useState([])

  useEffect(() => {
    getMyContacts().then(setContacts).catch(() => {}) // keep the list we already have
  }, [show])

  if (!show) return null

  return (
    <div className="alert alert-danger mt-3 mb-0" role="alert">
      <p className="fw-semibold mb-2">
        {failed ? "The SOS didn't go through. Call someone now." : 'SOS is on. Call someone now.'}
      </p>
      <div className="d-flex flex-wrap gap-2">
        {contacts.filter((c) => c.phone).map((c) => (
          <a key={c.id} href={`tel:${c.phone}`} className="btn btn-danger">Call {c.name}</a>
        ))}
        <a href="tel:15" className="btn btn-outline-danger">Police 15</a>
      </div>
    </div>
  )
}

export default SosCalls
