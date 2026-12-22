// UsersManagement.jsx — full CRUD on the "users" collection.
//   Read:   table with search, filters (role, gender, verified/unverified/blocked), sorting and pagination
//   Create: "Add user" → UserFormModal
//   Update: Edit, Verify, Block / Unblock
//   Delete: with a confirmation dialog
// Every change goes through dataService, so it is saved in localStorage (Firebase later).
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Alert, Dropdown, Modal } from 'react-bootstrap'
import { useAuth } from '../../hooks/useAuth'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getUsers, getContacts, getReports, createUser, updateUser, deleteUser } from '../../services/dataService'
import Loading from '../../components/Loading'
import EmptyState from '../../components/EmptyState'
import StatusBadge from '../../components/StatusBadge'
import TablePagination from '../../components/TablePagination'
import ConfirmModal from '../../components/ConfirmModal'
import Icon from '../../components/Icon'
import UserFormModal from './UserFormModal'
import { formatDate, initials } from '../../utils/format'

const PAGE_SIZE = 8

async function loadUsersPage() {
  const [users, contacts, reports] = await Promise.all([getUsers(), getContacts(), getReports()])
  return { users, contacts, reports }
}

// The three account states shown in the "Status" column
const accountStatus = (u) => (u.blocked ? 'blocked' : u.verified ? 'verified' : 'unverified')

// Clickable column header that sorts the table (aria-sort tells screen readers the order)
function SortHeader({ label, field, sort, onSort }) {
  const active = sort.field === field
  return (
    <th scope="col" aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="sort-button" onClick={() => onSort(field)}>
        {label}
        <span aria-hidden="true" className="ms-1">{active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
      </button>
    </th>
  )
}

function UsersManagement() {
  const { user: me } = useAuth()
  const { refreshCounts } = useOutletContext()
  const { data, loading, error, reload } = useAsyncData(loadUsersPage)

  // Filters, sorting, paging
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('all')
  const [gender, setGender] = useState('all')
  const [state, setState] = useState('all')
  const [sort, setSort] = useState({ field: 'createdAt', dir: 'desc' })
  const [page, setPage] = useState(1)

  // Modals and feedback
  const [viewing, setViewing] = useState(null) // user shown in the details modal
  const [form, setForm] = useState(null) // { user } for edit, { user: null } for add
  const [confirm, setConfirm] = useState(null) // { action: 'delete' | 'block', user }
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' }) // success or error banner

  if (loading) return <Loading message="Loading users…" />
  if (error) return <Alert variant="danger">{error}</Alert>

  const { users, contacts, reports } = data

  // ---------- Filter → sort → page ----------
  const q = search.trim().toLowerCase()
  const filtered = users.filter(
    (u) =>
      (role === 'all' || u.role === role) &&
      (gender === 'all' || u.gender === gender) &&
      (state === 'all' || accountStatus(u) === state) &&
      [u.name, u.email, u.phone, u.organization].some((text) => (text || '').toLowerCase().includes(q)),
  )
  const sorted = [...filtered].sort((a, b) => {
    const x = a[sort.field]
    const y = b[sort.field]
    const result = typeof x === 'number' ? x - y : String(x).localeCompare(String(y))
    return sort.dir === 'asc' ? result : -result
  })
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageRows = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  // Any filter change → back to page 1
  const filterSetter = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }

  function handleSort(field) {
    setSort((prev) => ({ field, dir: prev.field === field && prev.dir === 'asc' ? 'desc' : 'asc' }))
  }

  // ---------- Actions (each one: save → reload table → show message) ----------
  // If the server refuses (e.g. "You can't block yourself"), show its message in red.
  async function run(action, successText) {
    setBusy(true)
    try {
      await action()
      await reload()
      refreshCounts()
      setMessage({ type: 'success', text: successText })
    } catch (err) {
      setMessage({ type: 'danger', text: err.message })
    }
    setBusy(false)
  }

  const verify = (u) => run(() => updateUser(u.uid, { verified: true }), `${u.name} is now verified.`)
  const unblock = (u) => run(() => updateUser(u.uid, { blocked: false }), `${u.name} has been unblocked.`)

  async function confirmAction() {
    const { action, user: u } = confirm
    if (action === 'delete') await run(() => deleteUser(u.uid), `${u.name} was deleted.`)
    if (action === 'block') await run(() => updateUser(u.uid, { blocked: true }), `${u.name} has been blocked.`)
    setConfirm(null)
  }

  // Errors here are NOT caught: UserFormModal catches them and shows them inside the form
  // (e.g. "That email is already in use." under the Email field)
  async function saveUser(values) {
    if (form.user) await updateUser(form.user.uid, values)
    else await createUser(values)
    await reload()
    refreshCounts()
    setMessage({ type: 'success', text: `${values.name} was ${form.user ? 'updated' : 'added'}.` })
    setForm(null)
  }

  // Extra info for the details modal
  const contactsOf = (uid) => contacts.filter((c) => c.ownerUid === uid)
  const reportsAgainst = (uid) => reports.filter((r) => r.reportedUid === uid)

  return (
    <section aria-labelledby="users-title">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 id="users-title" className="h4 mb-0">
          Users <span className="text-muted-owl fs-6">({users.length})</span>
        </h2>
        <button type="button" className="btn btn-primary" onClick={() => setForm({ user: null })}>
          + Add user
        </button>
      </div>

      {message.text && (
        <Alert
          variant={message.type}
          dismissible
          onClose={() => setMessage({ type: '', text: '' })}
          role={message.type === 'danger' ? 'alert' : 'status'}
        >
          {message.text}
        </Alert>
      )}

      {/* ---------- Filters ---------- */}
      <div className="owl-card filter-bar mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-12 col-lg-4">
            <label htmlFor="u-search" className="form-label small mb-1">Search</label>
            <input
              id="u-search"
              type="search"
              className="form-control"
              placeholder="Name, email, phone or organization"
              value={search}
              onChange={filterSetter(setSearch)}
            />
          </div>
          <div className="col-4 col-lg-2">
            <label htmlFor="u-role" className="form-label small mb-1">Role</label>
            <select id="u-role" className="form-select" value={role} onChange={filterSetter(setRole)}>
              <option value="all">All</option>
              <option value="user">Users</option>
              <option value="guardian">Guardians</option>
              <option value="admin">Admins</option>
            </select>
          </div>
          <div className="col-4 col-lg-3">
            <label htmlFor="u-gender" className="form-label small mb-1">Gender</label>
            <select id="u-gender" className="form-select" value={gender} onChange={filterSetter(setGender)}>
              <option value="all">All</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </div>
          <div className="col-4 col-lg-3">
            <label htmlFor="u-state" className="form-label small mb-1">Status</label>
            <select id="u-state" className="form-select" value={state} onChange={filterSetter(setState)}>
              <option value="all">All</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>
        </div>
      </div>

      {/* ---------- Table ---------- */}
      {sorted.length === 0 ? (
        <EmptyState icon="users" title="No users match your filters" />
      ) : (
        <>
          <div className="owl-card p-0">
            <div className="table-responsive" tabIndex={0} role="region" aria-label="Scrollable table">
              <table className="table owl-table align-middle mb-0">
                <caption className="visually-hidden">Users. Column headers with arrows can be sorted.</caption>
                <thead>
                  <tr>
                    <SortHeader label="Name" field="name" sort={sort} onSort={handleSort} />
                    <th scope="col">Role</th>
                    <th scope="col">Gender</th>
                    <SortHeader label="Walks" field="walksCompleted" sort={sort} onSort={handleSort} />
                    <SortHeader label="Joined" field="createdAt" sort={sort} onSort={handleSort} />
                    <th scope="col">Status</th>
                    <th scope="col"><span className="visually-hidden">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((u) => {
                    const isMe = u.uid === me.uid
                    return (
                      <tr key={u.uid}>
                        <th scope="row">
                          <div className="d-flex align-items-center gap-2">
                            <span className="table-avatar" aria-hidden="true">{initials(u.name)}</span>
                            <span>
                              <span className="d-block fw-semibold">{u.name}{isMe && ' (you)'}</span>
                              <small className="text-muted-owl fw-normal">{u.email}</small>
                            </span>
                          </div>
                        </th>
                        <td className="text-capitalize">{u.role}</td>
                        <td className="text-capitalize">{u.gender}</td>
                        <td>{u.walksCompleted}</td>
                        <td className="text-nowrap">{formatDate(u.createdAt)}</td>
                        <td><StatusBadge status={accountStatus(u)} /></td>
                        <td className="text-end text-nowrap">
                          <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => setViewing(u)}>
                            View<span className="visually-hidden"> {u.name}</span>
                          </button>
                          <Dropdown className="d-inline-block" align="end">
                            <Dropdown.Toggle size="sm" variant="primary" id={`actions-${u.uid}`} disabled={busy}>
                              Actions<span className="visually-hidden"> for {u.name}</span>
                            </Dropdown.Toggle>
                            {/* "fixed" lets the menu float above the table instead of being cut off by its scroll box */}
                            <Dropdown.Menu popperConfig={{ strategy: 'fixed' }}>
                              {!u.verified && <Dropdown.Item as="button" onClick={() => verify(u)}>Verify</Dropdown.Item>}
                              <Dropdown.Item as="button" onClick={() => setForm({ user: u })}>Edit</Dropdown.Item>
                              {u.blocked ? (
                                <Dropdown.Item as="button" onClick={() => unblock(u)}>Unblock</Dropdown.Item>
                              ) : (
                                <Dropdown.Item as="button" disabled={isMe} onClick={() => setConfirm({ action: 'block', user: u })}>
                                  Block
                                </Dropdown.Item>
                              )}
                              <Dropdown.Divider />
                              <Dropdown.Item
                                as="button"
                                className="text-danger"
                                disabled={isMe}
                                onClick={() => setConfirm({ action: 'delete', user: u })}
                              >
                                Delete
                              </Dropdown.Item>
                            </Dropdown.Menu>
                          </Dropdown>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <TablePagination page={currentPage} pageSize={PAGE_SIZE} totalItems={sorted.length} onChange={setPage} />
        </>
      )}

      {/* ---------- View details ---------- */}
      <Modal show={Boolean(viewing)} onHide={() => setViewing(null)} centered>
        {viewing && (
          <>
            <Modal.Header closeButton>
              <Modal.Title as="h2" className="h5 d-flex align-items-center gap-2">
                <span className="table-avatar" aria-hidden="true">{initials(viewing.name)}</span>
                {viewing.name}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <StatusBadge status={accountStatus(viewing)} />
              <dl className="person-details mt-3 mb-0">
                <dt>User ID</dt><dd><code>{viewing.uid}</code></dd>
                <dt>Email</dt><dd>{viewing.email}</dd>
                <dt>Phone</dt><dd>{viewing.phone || '—'}</dd>
                <dt>Organization</dt><dd>{viewing.organization}</dd>
                <dt>Role</dt><dd className="text-capitalize">{viewing.role}</dd>
                <dt>Gender</dt><dd className="text-capitalize">{viewing.gender}</dd>
                <dt>CNIC</dt><dd>•••••-••••{viewing.cnicLast4.slice(0, 3)}-{viewing.cnicLast4.slice(3)} <small className="text-muted-owl">(last 4 only)</small></dd>
                <dt>Verified via</dt><dd>{viewing.verified ? (viewing.verifiedVia === 'email' ? (viewing.email.endsWith('.edu.pk') ? 'University email' : 'Email') : 'Phone OTP') : 'Not verified'}</dd>
                <dt>Walks</dt><dd>{viewing.walksCompleted} completed</dd>
                <dt>Joined</dt><dd>{formatDate(viewing.createdAt)}</dd>
                <dt>Trusted circle</dt>
                <dd>
                  {contactsOf(viewing.uid).length
                    ? contactsOf(viewing.uid).map((c) => `${c.name} (${c.relation})`).join(', ')
                    : 'None'}
                </dd>
                <dt>Reports</dt>
                <dd>
                  {reportsAgainst(viewing.uid).length} against this user
                  {reportsAgainst(viewing.uid).some((r) => r.status === 'open') && (
                    <span className="d-inline-flex align-items-center gap-1 text-danger ms-1">
                      <Icon name="alert" size={14} /> open
                    </span>
                  )}
                </dd>
              </dl>
            </Modal.Body>
          </>
        )}
      </Modal>

      {/* ---------- Add / Edit (new key each time → fresh form) ---------- */}
      {form && (
        <UserFormModal
          key={form.user?.uid || 'new'}
          show
          user={form.user}
          onSave={saveUser}
          onClose={() => setForm(null)}
        />
      )}

      {/* ---------- Confirm block / delete ---------- */}
      <ConfirmModal
        show={Boolean(confirm)}
        title={confirm?.action === 'delete' ? `Delete ${confirm?.user.name}?` : `Block ${confirm?.user.name}?`}
        confirmText={confirm?.action === 'delete' ? 'Delete user' : 'Block user'}
        variant="danger"
        busy={busy}
        onConfirm={confirmAction}
        onCancel={() => setConfirm(null)}
      >
        {confirm?.action === 'delete'
          ? 'This permanently removes the user from Night Owl. This cannot be undone.'
          : 'A blocked user cannot log in, post walks or be matched until they are unblocked.'}
      </ConfirmModal>
    </section>
  )
}

export default UsersManagement
