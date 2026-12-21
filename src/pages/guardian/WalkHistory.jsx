// WalkHistory.jsx — past walks of everyone I follow.
// Search (name, companion, place), status filter and pagination (8 rows per page).
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Loading from '../../components/Loading'
import EmptyState from '../../components/EmptyState'
import StatusBadge from '../../components/StatusBadge'
import TablePagination from '../../components/TablePagination'
import { formatDate, formatTime, durationMinutes } from '../../utils/format'

const PAGE_SIZE = 8

function WalkHistory() {
  const { loading, sessions, people } = useOutletContext()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)

  if (loading) return <Loading message="Loading walk history…" />

  // One row per (walk, person I follow). Active walks are on the Overview, not here.
  const myUids = new Set(people.map((p) => p.uid))
  const rows = sessions
    .filter((s) => s.status !== 'active')
    .flatMap((s) =>
      s.participants
        .filter((uid) => myUids.has(uid))
        .map((uid) => {
          const companionUid = s.participants.find((other) => other !== uid)
          const me = s.members[uid]
          return {
            key: `${s.id}-${uid}`,
            walker: me.name,
            companion: s.members[companionUid]?.name || '—',
            from: me.start.address,
            to: me.destination.address,
            departAt: s.departAt,
            completedAt: s.completedAt,
            status: s.status,
          }
        }),
    )

  // Search + filter
  const query = search.trim().toLowerCase()
  const filtered = rows.filter(
    (r) =>
      (status === 'all' || r.status === status) &&
      [r.walker, r.companion, r.from, r.to].some((text) => text.toLowerCase().includes(query)),
  )

  // Pagination: if a filter shrinks the list, don't stay on an empty page
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  // Changing a filter goes back to page 1
  const onSearch = (e) => {
    setSearch(e.target.value)
    setPage(1)
  }
  const onStatus = (e) => {
    setStatus(e.target.value)
    setPage(1)
  }

  return (
    <section aria-labelledby="history-title">
      <h2 id="history-title" className="h4 mb-3">Walk history</h2>

      <div className="owl-card filter-bar mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-12 col-md-8">
            <label htmlFor="history-search" className="form-label small mb-1">Search walker, companion or place</label>
            <input
              id="history-search"
              type="search"
              className="form-control"
              placeholder="e.g. Lalarukh or Iqra"
              value={search}
              onChange={onSearch}
            />
          </div>
          <div className="col-12 col-md-4">
            <label htmlFor="history-status" className="form-label small mb-1">Status</label>
            <select id="history-status" className="form-select" value={status} onChange={onStatus}>
              <option value="all">All</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="declined">Declined</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="route" title={rows.length ? 'No walks match your search' : 'No past walks yet'} />
      ) : (
        <>
          <div className="owl-card p-0 overflow-hidden">
            <div className="table-responsive" tabIndex={0} role="region" aria-label="Scrollable table">
              <table className="table owl-table align-middle mb-0">
                <caption className="visually-hidden">Past walks, newest first</caption>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Walker</th>
                    <th scope="col">Companion</th>
                    <th scope="col">Route</th>
                    <th scope="col">Duration</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((r) => (
                    <tr key={r.key}>
                      <td className="text-nowrap">
                        <span className="d-block">{formatDate(r.departAt)}</span>
                        <small className="text-muted-owl">{formatTime(r.departAt)}</small>
                      </td>
                      <th scope="row" className="fw-semibold">{r.walker}</th>
                      <td>{r.companion}</td>
                      <td>
                        {r.from} <span aria-hidden="true">→</span>
                        <span className="visually-hidden"> to </span> {r.to}
                      </td>
                      <td className="text-nowrap">
                        {r.completedAt ? `${durationMinutes(r.departAt, r.completedAt)} min` : '—'}
                      </td>
                      <td><StatusBadge status={r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <TablePagination page={currentPage} pageSize={PAGE_SIZE} totalItems={filtered.length} onChange={setPage} />
        </>
      )}
    </section>
  )
}

export default WalkHistory
