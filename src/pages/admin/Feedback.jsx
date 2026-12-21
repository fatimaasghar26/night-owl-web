// Feedback.jsx — messages sent through the website's Contact form, newest first.
import { Alert } from 'react-bootstrap'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getFeedback } from '../../services/dataService'
import Loading from '../../components/Loading'
import EmptyState from '../../components/EmptyState'
import { formatDateTime } from '../../utils/format'

function Feedback() {
  const { data: feedback, loading, error } = useAsyncData(getFeedback)

  if (loading) return <Loading message="Loading feedback…" />
  if (error) return <Alert variant="danger">{error}</Alert>
  if (feedback.length === 0) {
    return <EmptyState icon="mail" title="No feedback yet">Messages from the Contact page will appear here.</EmptyState>
  }

  const average = feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length

  return (
    <>
      <p>
        {feedback.length} message{feedback.length === 1 ? '' : 's'} · average rating{' '}
        <strong>{average.toFixed(1)} / 5</strong>
      </p>
      <div className="row g-3">
        {feedback.map((f) => (
          <div key={f.id} className="col-12">
            <article className="card shadow-sm">
              <div className="card-body">
                <div className="d-flex justify-content-between flex-wrap gap-2">
                  <h2 className="h6 mb-1">{f.subject}</h2>
                  <span aria-label={`Rating ${f.rating} out of 5`}>
                    {'★'.repeat(f.rating)}
                    <span className="text-muted-owl">{'★'.repeat(5 - f.rating)}</span>
                  </span>
                </div>
                <p className="small text-muted-owl mb-2">
                  {f.name} · <a href={`mailto:${f.email}`}>{f.email}</a> · {formatDateTime(f.createdAt)}
                </p>
                <p className="mb-0" style={{ whiteSpace: 'pre-line' }}>{f.message}</p>
              </div>
            </article>
          </div>
        ))}
      </div>
    </>
  )
}

export default Feedback
