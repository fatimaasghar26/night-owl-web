// Navbar.jsx — the olive top bar shown on every page.
// Uses react-bootstrap's Navbar so it collapses into a hamburger menu on phones.
import { Navbar as BsNavbar, Nav, NavDropdown, Container } from 'react-bootstrap'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { IMAGES } from '../data/images'
import { useAuth } from '../hooks/useAuth'
import { dashboardPath, ROLE_NAMES } from '../services/authService'

// The public links, kept in one array so it's easy to add/remove a page
const publicLinks = [
  { to: '/', label: 'Home' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/safety', label: 'Safety & Helplines' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  // After logging out, go to the login page (so it's clear the user is signed out)
  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    // collapseOnSelect: on mobile, the menu closes after a link is clicked
    <BsNavbar expand="xl" variant="dark" sticky="top" collapseOnSelect className="owl-navbar py-2">
      <Container>
        {/* Logo + name, links back to the home page */}
        <BsNavbar.Brand as={Link} to="/" className="d-flex align-items-center gap-2">
          <img src={IMAGES.logo} alt="" width="40" height="40" />
          <span>Night Owl</span>
        </BsNavbar.Brand>

        <BsNavbar.Toggle aria-controls="main-nav" aria-label="Toggle navigation menu" />

        <BsNavbar.Collapse id="main-nav">
          <Nav className="ms-auto align-items-xl-center gap-xl-1" as="ul">
            {publicLinks.map((link) => (
              <Nav.Item as="li" key={link.to}>
                {/* "end" makes "/" active only on the home page, not on every page */}
                <Nav.Link as={NavLink} to={link.to} end={link.to === '/'} eventKey={link.to}>
                  {link.label}
                </Nav.Link>
              </Nav.Item>
            ))}
            {/* Logged in → a link to their own dashboard */}
            {user && (
              <Nav.Item as="li">
                <Nav.Link as={NavLink} to={dashboardPath(user.role)} eventKey="dashboard">
                  Dashboard
                </Nav.Link>
              </Nav.Item>
            )}
          </Nav>

          {user ? (
            // Logged in: user menu with name, role and Logout
            <Nav className="ms-xl-3 mt-2 mt-xl-0">
              <NavDropdown
                align="end"
                id="user-menu"
                title={
                  <span className="d-inline-flex align-items-center gap-2">
                    <span className="user-avatar" aria-hidden="true">{user.name.charAt(0)}</span>
                    {user.name.split(' ')[0]}
                  </span>
                }
              >
                <NavDropdown.ItemText>
                  <strong className="d-block">{user.name}</strong>
                  <small className="text-muted-owl">{ROLE_NAMES[user.role]}</small>
                </NavDropdown.ItemText>
                <NavDropdown.Divider />
                <NavDropdown.Item as={Link} to={dashboardPath(user.role)}>
                  My dashboard
                </NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/profile">
                  My profile &amp; settings
                </NavDropdown.Item>
                <NavDropdown.Item as="button" onClick={handleLogout}>
                  Log out
                </NavDropdown.Item>
              </NavDropdown>
            </Nav>
          ) : (
            // Logged out: Login / Register buttons
            <div className="d-flex gap-2 ms-xl-3 mt-3 mt-xl-0">
              <Link to="/login" className="btn btn-outline-cream btn-sm px-3">
                Login
              </Link>
              <Link to="/register" className="btn btn-cream btn-sm px-3">
                Register
              </Link>
            </div>
          )}
        </BsNavbar.Collapse>
      </Container>
    </BsNavbar>
  )
}

export default Navbar
