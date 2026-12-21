// Layout.jsx — the frame around every page: Navbar on top, Footer at the bottom,
// and the current page in the middle (<Outlet /> is where react-router puts it).
// It also handles three things every page needs:
//   1. a unique browser-tab title per page (screen readers announce it)
//   2. scroll to the top and move keyboard focus to the content after navigating
//   3. a loading spinner while a lazily-loaded page downloads (<Suspense>)
import { useEffect, useRef, Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import Loading from './Loading'
import VerifyEmailBanner from './VerifyEmailBanner'

// Page titles by URL. The first matching prefix wins, so more specific paths come first.
const TITLES = [
  ['/how-it-works', 'How It Works'],
  ['/safety', 'Safety Tips & Helplines'],
  ['/about', 'About Us'],
  ['/contact', 'Contact & Feedback'],
  ['/profile', 'My profile'],
  ['/login', 'Log in'],
  ['/register', 'Create an account'],
  ['/verify-email', 'Verify your email'],
  ['/walk', 'My walk'],
  ['/guardian/track', 'Live tracking'],
  ['/guardian/alerts', 'Alerts'],
  ['/guardian/history', 'Walk history'],
  ['/guardian', 'Guardian dashboard'],
  ['/admin/users', 'Users · Admin'],
  ['/admin/reports', 'Reports · Admin'],
  ['/admin/sos', 'SOS log · Admin'],
  ['/admin/feedback', 'Feedback · Admin'],
  ['/admin', 'Admin dashboard'],
]

function titleFor(pathname) {
  if (pathname === '/') return 'Night Owl — No one walks home alone'
  const match = TITLES.find(([prefix]) => pathname.startsWith(prefix))
  return `${match ? match[1] : 'Page not found'} | Night Owl`
}

function Layout() {
  const { pathname } = useLocation()
  const mainRef = useRef(null)
  const firstLoad = useRef(true)

  useEffect(() => {
    document.title = titleFor(pathname)
    window.scrollTo(0, 0)
    // After clicking a link, keyboard/screen-reader users start at the new content,
    // not back at the top of the navbar. (Skip this on the very first page load.)
    if (firstLoad.current) {
      firstLoad.current = false
    } else {
      mainRef.current?.focus({ preventScroll: true })
    }
  }, [pathname])

  return (
    <div className="app-shell">
      {/* Lets keyboard users jump past the navbar straight to the content */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Navbar />
      <VerifyEmailBanner />

      <main id="main-content" ref={mainRef} className="app-main" tabIndex="-1">
        <Suspense fallback={<Loading message="Loading page…" />}>
          <Outlet />
        </Suspense>
      </main>

      <Footer />
    </div>
  )
}

export default Layout
