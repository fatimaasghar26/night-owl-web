// PasswordInput.jsx — a password box with a Show / Hide button.
// Used on Login, Register and Profile (change password), so all three behave the same.
//
// Usage: <PasswordInput id="reg-password" value={...} onChange={...}
//          className="form-control" error="Too short" autoComplete="new-password" />
// Every normal <input> prop is passed straight through to the input.
// The error message is shown under the box; its id is `${id}-error`, so set
// aria-describedby to that id (Register's fieldProps already does).
import { useState } from 'react'

function PasswordInput({ error, ...inputProps }) {
  const [visible, setVisible] = useState(false)

  return (
    // has-validation keeps the rounded corners correct when the error shows
    <div className="input-group has-validation">
      <input {...inputProps} type={visible ? 'text' : 'password'} />
      <button
        type="button"
        className="btn btn-outline-primary password-toggle"
        onClick={() => setVisible(!visible)}
        aria-pressed={visible} // screen readers hear "Show password, toggle button, pressed/not pressed"
        aria-controls={inputProps.id}
      >
        {visible ? 'Hide' : 'Show'}
        <span className="visually-hidden"> password</span>
      </button>
      <div id={`${inputProps.id}-error`} className="invalid-feedback">
        {error}
      </div>
    </div>
  )
}

export default PasswordInput
