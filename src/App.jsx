// App.jsx — the "map" of the website: which URL shows which page.
// <AuthProvider> wraps everything so every page knows who is logged in.
// Every route sits inside <Layout />, so all pages share the Navbar and Footer.
//
// Code splitting: the guardian and admin pages use big libraries (Leaflet maps,
// Chart.js). With React.lazy they are downloaded only when someone opens them,
// so public visitors get a much smaller, faster site. <Suspense> in Layout.jsx
// shows a spinner during that short download.
import { lazy } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import NotFound from './pages/NotFound'
import Home from './pages/public/Home'
import HowItWorks from './pages/public/HowItWorks'
import Safety from './pages/public/Safety'
import About from './pages/public/About'
import Contact from './pages/public/Contact'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import VerifyEmail from './pages/auth/VerifyEmail'

// ---------- Loaded on demand (only when someone opens these pages) ----------
const WalkerHome = lazy(() => import('./pages/walker/WalkerHome'))
const GuardianLayout = lazy(() => import('./pages/guardian/GuardianLayout'))
const Overview = lazy(() => import('./pages/guardian/Overview'))
const LiveTracking = lazy(() => import('./pages/guardian/LiveTracking'))
const Alerts = lazy(() => import('./pages/guardian/Alerts'))
const WalkHistory = lazy(() => import('./pages/guardian/WalkHistory'))
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const UsersManagement = lazy(() => import('./pages/admin/UsersManagement'))
const Reports = lazy(() => import('./pages/admin/Reports'))
const SosLog = lazy(() => import('./pages/admin/SosLog'))
const Feedback = lazy(() => import('./pages/admin/Feedback'))
const Profile = lazy(() => import('./pages/Profile'))

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            {/* ---------- A. Public website ---------- */}
            <Route path="/" element={<Home />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/safety" element={<Safety />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />

            {/* ---------- B. Authentication ---------- */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email" element={<VerifyEmail />} />

            {/* ---------- My profile (any logged-in user, so no roles list) ---------- */}
            <Route element={<ProtectedRoute />}>
              <Route path="/profile" element={<Profile />} />
            </Route>

            {/* ---------- C. Walker page (walkers only; role "user") ---------- */}
            <Route element={<ProtectedRoute roles={['user']} />}>
              <Route path="/walk" element={<WalkerHome />} />
            </Route>

            {/* ---------- D. Guardian dashboard (guardians only) ---------- */}
            {/* ProtectedRoute checks the role, GuardianLayout loads the data + tabs */}
            <Route element={<ProtectedRoute roles={['guardian']} />}>
              <Route element={<GuardianLayout />}>
                <Route path="/guardian" element={<Overview />} />
                <Route path="/guardian/track/:trackId" element={<LiveTracking />} />
                <Route path="/guardian/alerts" element={<Alerts />} />
                <Route path="/guardian/history" element={<WalkHistory />} />
              </Route>
            </Route>

            {/* ---------- E. Admin panel (admins only) ---------- */}
            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/users" element={<UsersManagement />} />
                <Route path="/admin/reports" element={<Reports />} />
                <Route path="/admin/sos" element={<SosLog />} />
                <Route path="/admin/feedback" element={<Feedback />} />
              </Route>
            </Route>

            {/* Any other URL → 404 page */}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
