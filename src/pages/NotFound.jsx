// NotFound.jsx — the 404 page, shown for any URL that doesn't match a route.
import { Link } from 'react-router-dom'
import { IMAGES } from '../data/images'

function NotFound() {
  return (
    <section className="container py-5 text-center">
      <div className="owl-card mx-auto" style={{ maxWidth: 520 }}>
        <img src={IMAGES.logo} alt="" width="110" height="110" className="mb-3" />
        <h1 className="display-5">404</h1>
        <p className="lead">Even owls get lost at night.</p>
        <p className="text-muted-owl">The page you are looking for doesn't exist or has moved.</p>
        <Link to="/" className="btn btn-primary px-4">
          Back to Home
        </Link>
      </div>
    </section>
  )
}

export default NotFound
