// Footer.jsx — shown at the bottom of every page.
// Three columns on desktop, stacked on mobile (Bootstrap grid: col-12 col-md-4).
import { Link } from 'react-router-dom'
import { IMAGES } from '../data/images'
// Pakistani emergency helplines — "tel:" links open the phone dialer on mobiles
import { HELPLINES as helplines } from '../data/siteContent'

// Worked out once when the site loads (not on every render)
const year = new Date().getFullYear()

function Footer() {
  return (
    <footer className="owl-footer mt-5">
      <div className="container py-5">
        <div className="row g-4">
          {/* Column 1: about */}
          <section className="col-12 col-md-4" aria-labelledby="footer-about">
            <div className="d-flex align-items-center gap-2 mb-2">
              <img src={IMAGES.logo} alt="" width="36" height="36" />
              <h2 id="footer-about" className="mb-0">Night Owl</h2>
            </div>
            <p className="mb-0">
              No one walks home alone. Night Owl matches people walking similar routes at night
              and keeps their families informed until they arrive.
            </p>
          </section>

          {/* Column 2: quick links */}
          <nav className="col-6 col-md-4" aria-labelledby="footer-links">
            <h2 id="footer-links">Quick links</h2>
            <ul className="list-unstyled mb-0">
              <li><Link to="/how-it-works">How It Works</Link></li>
              <li><Link to="/safety">Safety Tips</Link></li>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/contact">Contact & Feedback</Link></li>
              <li><Link to="/login">Guardian / Admin Login</Link></li>
            </ul>
          </nav>

          {/* Column 3: emergency helplines */}
          <section className="col-6 col-md-4" aria-labelledby="footer-help">
            <h2 id="footer-help">Emergency helplines</h2>
            <ul className="list-unstyled mb-0">
              {helplines.map((h) => (
                <li key={h.number}>
                  <a href={`tel:${h.number}`}>
                    {h.name}: <strong>{h.number}</strong>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* Bottom strip: copyright + course info */}
      <div className="footer-bottom">
        <div className="container py-3 d-flex flex-column flex-md-row justify-content-between gap-2">
          <span>© {year} Night Owl. All rights reserved.</span>
          <span>Web Development project · COMSATS University Islamabad, Wah Campus</span>
        </div>
      </div>
    </footer>
  )
}

export default Footer
