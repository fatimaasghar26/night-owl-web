// RolePicker.jsx — two big radio buttons: Guardian or Admin.
// Real <input type="radio"> elements underneath, so keyboard and screen readers work.
import Icon from './Icon'

const ROLES = [
  { value: 'guardian', label: 'Guardian', hint: 'Family / trusted contact', icon: 'heart' },
  { value: 'admin', label: 'Admin', hint: 'Night Owl team', icon: 'shield' },
]

function RolePicker({ value, onChange }) {
  return (
    <fieldset className="mb-4">
      <legend className="form-label fs-6 mb-2">I am logging in as</legend>
      <div className="row g-2">
        {ROLES.map((role) => (
          <div key={role.value} className="col-6">
            <input
              type="radio"
              className="btn-check"
              name="role"
              id={`role-${role.value}`}
              value={role.value}
              checked={value === role.value}
              onChange={(e) => onChange(e.target.value)}
            />
            <label className="role-option w-100" htmlFor={`role-${role.value}`}>
              <Icon name={role.icon} size={22} />
              <span>
                <strong className="d-block">{role.label}</strong>
                <small>{role.hint}</small>
              </span>
            </label>
          </div>
        ))}
      </div>
    </fieldset>
  )
}

export default RolePicker
