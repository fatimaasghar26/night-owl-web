// Loading.jsx — a centred spinner with a message, used while data loads.
import { Spinner } from 'react-bootstrap'

function Loading({ message = 'Loading…' }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 gap-3" role="status">
      <Spinner animation="border" variant="primary" aria-hidden="true" />
      <span className="text-muted-owl">{message}</span>
    </div>
  )
}

export default Loading
