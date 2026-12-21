// AuthLayout.jsx — the two-column frame for Login and Register:
// illustration panel on the left (desktop) / on top (mobile), form card on the right.
import { IMAGES } from '../data/images'

function AuthLayout({ title, subtitle, children }) {
  return (
    <section className="container py-4 py-lg-5">
      <div className="auth-shell row g-0 mx-auto">
        {/* Illustration panel */}
        <div className="col-12 col-lg-5 auth-art">
          <img src={IMAGES.logo} alt="" width="64" height="64" className="mb-3" />
          <p className="auth-art-title">No one walks home alone</p>
          <p className="auth-art-text d-none d-sm-block">
            Walk with a verified partner, share your location, and let your family know you arrived safely.
          </p>
          <img
            src={IMAGES.nightWalk}
            alt="Two women walking home together at night"
            className="img-fluid auth-art-image d-none d-lg-block"
          />
        </div>

        {/* Form panel */}
        <div className="col-12 col-lg-7 auth-form">
          <h1 className="h2 mb-1">{title}</h1>
          {subtitle && <p className="text-muted-owl mb-4">{subtitle}</p>}
          {children}
        </div>
      </div>
    </section>
  )
}

export default AuthLayout
