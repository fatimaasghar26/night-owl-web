// RolePicker.jsx — big radio buttons: Walker, Guardian or Admin.
// Register uses it without the Admin option (admins can't sign up).
// Real <input type="radio"> elements underneath, so keyboard and screen readers work.
import Icon from './Icon'

const ROLES = [
  { value: 'user', label: 'Walker', hint: 'I walk with a partner', icon: 'walk' },
  { value: 'guardian', label: 'Guardian', hint: 'Family / trusted contact', icon: 'heart' },
  { value: 'admin', label: 'Admin', hint: 'Night Owl team', icon: 'shield' },
]

function RolePicker({ value, onChange, label = 'I am logging in as', withAdmin = true }) {
  const roles = withAdmin ? ROLES : ROLES.filter((r) => r.value !== 'admin')
  return (
    <fieldset className="mb-4">
      <legend className="form-label fs-6 mb-2">{label}</legend>
      <div className="row g-2">
        {roles.map((role) => (
          <div key={role.value} className={withAdmin ? 'col-12 col-sm-4' : 'col-6'}>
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
