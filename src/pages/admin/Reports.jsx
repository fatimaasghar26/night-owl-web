// Reports.jsx — users reporting other users. The admin can Resolve or Dismiss
// each open report, and block the reported user straight from here.
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Alert } from 'react-bootstrap'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getReports, getUsers, updateReport, updateUser } from '../../services/dataService'
import Loading from '../../components/Loading'
import EmptyState from '../../components/EmptyState'
import StatusBadge from '../../components/StatusBadge'
import ConfirmModal from '../../components/ConfirmModal'
import { formatDateTime, timeAgo } from '../../utils/format'

async function loadReportsPage() {
  const [reports, users] = await Promise.all([getReports(), getUsers()])
  return {
    reports: [...reports].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    users,
  }
}

function Reports() {
  const { refreshCounts } = useOutletContext()
  const { data, loading, error, reload } = useAsyncData(loadReportsPage)
  const [status, setStatus] = useState('open')
  const [busyId, setBusyId] = useState(null)
  const [blocking, setBlocking] = useState(null) // report whose user we're about to block
  const [message, setMessage] = useState({ type: '', text: '' })

  if (loading) return <Loading message="Loading reports…" />
  if (error) return <Alert variant="danger">{error}</Alert>

  const { reports, users } = data
  const userById = Object.fromEntries(users.map((u) => [u.uid, u]))
  const nameOf = (uid) => userById[uid]?.name || 'Deleted user'
  const visible = reports.filter((r) => status === 'all' || r.status === status)
  const countOf = (s) => reports.filter((r) => r.status === s).length

  // Save → reload → show a green message, or the server's error in red
  async function run(reportId, action, successText) {
    setBusyId(reportId)
    try {
      await action()
      await reload()
      refreshCounts()
      setMessage({ type: 'success', text: successText })
    } catch (err) {
      setMessage({ type: 'danger', text: err.message })
    }
    setBusyId(null)
  }

  const setReportStatus = (report, newStatus) =>
    run(
      report.id,
      () => updateReport(report.id, { status: newStatus }),
      `Report against ${nameOf(report.reportedUid)} marked as ${newStatus}.`,
    )

  // Block the reported user AND resolve the report in one go
  async function blockAndResolve() {
    const report = blocking
    await run(
      report.id,
      async () => {
        await updateUser(report.reportedUid, { blocked: true })
        await updateReport(report.id, { status: 'resolved' })
      },
      `${nameOf(report.reportedUid)} has been blocked and the report resolved.`,
    )
    setBlocking(null)
  }

  return (
    <section aria-labelledby="reports-title">
      <h2 id="reports-title" className="h4 mb-3">User reports</h2>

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

      {/* ---------- Status filter as segmented buttons ---------- */}
      <div className="btn-group mb-3 flex-wrap" role="group" aria-label="Filter reports by status">
        {[
          ['open', `Open (${countOf('open')})`],
          ['resolved', `Resolved (${countOf('resolved')})`],
          ['dismissed', `Dismissed (${countOf('dismissed')})`],
          ['all', `All (${reports.length})`],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`btn btn-sm ${status === value ? 'btn-primary' : 'btn-outline-primary'}`}
            aria-pressed={status === value}
            onClick={() => setStatus(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState icon="check" title={status === 'open' ? 'No open reports — nice work!' : 'No reports here'} />
      ) : (
        <div className="row g-3">
          {visible.map((r) => {
            const reported = userById[r.reportedUid]
            return (
              <article key={r.id} className="col-12 col-lg-6">
                <div className="owl-card h-100 d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <h3 className="h6 mb-0">
                      <span className="text-muted-owl fw-normal">Report against</span> {nameOf(r.reportedUid)}
                      {reported?.blocked && <span className="ms-2"><StatusBadge status="blocked" /></span>}
                    </h3>
                    <StatusBadge status={r.status} />
                  </div>
                  <blockquote className="report-reason mb-2">“{r.reason}”</blockquote>
                  <p className="small text-muted-owl mb-3">
                    Reported by <strong className="text-body">{nameOf(r.reporterUid)}</strong> ·{' '}
                    {formatDateTime(r.createdAt)} ({timeAgo(r.createdAt)})
                  </p>

                  <div className="d-flex flex-wrap gap-2 mt-auto">
                    {r.status === 'open' ? (
                      <>
                        <button type="button" className="btn btn-sm btn-success" disabled={busyId === r.id} onClick={() => setReportStatus(r, 'resolved')}>
                          Resolve
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-primary" disabled={busyId === r.id} onClick={() => setReportStatus(r, 'dismissed')}>
                          Dismiss
                        </button>
                        {reported && !reported.blocked && (
                          <button type="button" className="btn btn-sm btn-outline-danger" disabled={busyId === r.id} onClick={() => setBlocking(r)}>
                            Block user &amp; resolve
                          </button>
                        )}
                      </>
                    ) : (
                      <button type="button" className="btn btn-sm btn-outline-primary" disabled={busyId === r.id} onClick={() => setReportStatus(r, 'open')}>
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <ConfirmModal
        show={Boolean(blocking)}
        title={`Block ${blocking ? nameOf(blocking.reportedUid) : ''}?`}
        confirmText="Block & resolve"
        variant="danger"
        busy={Boolean(busyId)}
        onConfirm={blockAndResolve}
        onCancel={() => setBlocking(null)}
      >
        They won't be able to log in or be matched with anyone. You can unblock them later from Users.
      </ConfirmModal>
    </section>
  )
}

export default Reports
