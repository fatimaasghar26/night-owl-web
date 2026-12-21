// ConfirmModal.jsx — "Are you sure?" dialog for risky actions (delete, block…).
// Usage: <ConfirmModal show title="Delete user?" confirmText="Delete" variant="danger"
//          onConfirm={...} onCancel={...}>Body text</ConfirmModal>
import { Modal, Spinner } from 'react-bootstrap'

// confirmDisabled: grey out only the confirm button (e.g. until the user types a word)
function ConfirmModal({ show, title, children, confirmText = 'Confirm', variant = 'primary', busy, confirmDisabled, onConfirm, onCancel }) {
  return (
    <Modal show={show} onHide={onCancel} centered>
      <Modal.Header closeButton>
        <Modal.Title as="h2" className="h5">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>{children}</Modal.Body>
      <Modal.Footer>
        <button type="button" className="btn btn-outline-primary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="button" className={`btn btn-${variant}`} onClick={onConfirm} disabled={busy || confirmDisabled}>
          {busy && <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />}
          {confirmText}
        </button>
      </Modal.Footer>
    </Modal>
  )
}

export default ConfirmModal
