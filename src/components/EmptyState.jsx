// EmptyState.jsx — friendly message when a list has nothing to show.
import Icon from './Icon'

function EmptyState({ icon = 'moon', title, children }) {
  return (
    <div className="empty-state text-center">
      <div className="icon-badge mx-auto mb-3">
        <Icon name={icon} size={26} />
      </div>
      <h2 className="h5">{title}</h2>
      {children && <div className="text-muted-owl">{children}</div>}
    </div>
  )
}

export default EmptyState
