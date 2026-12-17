// AuthProvider.jsx — wraps the whole app (see App.jsx) and shares:
//   user      → the logged-in user object, or null
//   loading   → true while we check if someone is already logged in
//   loginWithEmail, requestOtp, verifyOtp, register, verifyEmail, resendVerification, logout
import { useState, useEffect } from 'react'
import { AuthContext } from './AuthContext'
import * as authService from '../services/authService'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // On first load: do we have a saved token? If so, ask the server who we are.
  useEffect(() => {
    authService
      .getCurrentUser()
      .then(setUser)
      .finally(() => setLoading(false))
  }, [])

  // If any API call says our login is no longer valid (expired token, blocked or
  // deleted account), api.js fires this event → treat the user as logged out.
  // ProtectedRoute then sends them to the Login page.
  useEffect(() => {
    const onLoggedOut = () => setUser(null)
    window.addEventListener('nightowl:logged-out', onLoggedOut)
    return () => window.removeEventListener('nightowl:logged-out', onLoggedOut)
  }, [])

  // Each function calls the service, then remembers the user in state
  async function loginWithEmail(email, password, role) {
    const u = await authService.loginWithEmail(email, password, role)
    setUser(u)
    return u
  }

  async function verifyOtp(phone, code, role) {
    const u = await authService.verifyOtp(phone, code, role)
    setUser(u)
    return u
  }

  // Returns the new user; emailSent tells the page whether the verification email went out
  async function register(details) {
    const { user: u, emailSent } = await authService.register(details)
    setUser(u)
    return { ...u, emailSent }
  }

  // Opening the emailed link: if this browser is logged in as that person, update them too
  async function verifyEmail(token) {
    const verified = await authService.verifyEmail(token)
    setUser((current) => (current?.uid === verified.uid ? verified : current))
    return verified
  }

  function logout() {
    authService.logout()
    setUser(null)
  }

  // ---------- Profile page ----------
  async function updateProfile(changes) {
    const u = await authService.updateProfile(user.uid, changes)
    setUser(u) // the navbar name updates straight away
    return u
  }

  async function updateSettings(settings) {
    const u = await authService.updateSettings(user.uid, settings)
    setUser(u)
    return u
  }

  const changePassword = (current, next) => authService.changePassword(user.uid, current, next)

  async function deleteAccount(password) {
    await authService.deleteAccount(user.uid, password)
    setUser(null) // the page guard then sends them to Login, which shows the "deleted" message
  }

  const value = {
    user,
    loading,
    loginWithEmail,
    requestOtp: authService.requestOtp, // doesn't change the user, so no wrapper needed
    verifyOtp,
    register,
    verifyEmail,
    resendVerification: authService.resendVerification,
    logout,
    updateProfile,
    updateSettings,
    changePassword,
    deleteAccount,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
