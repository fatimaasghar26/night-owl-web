// AuthProvider.jsx — wraps the whole app (see App.jsx) and shares:
//   user      → the logged-in user object, or null
//   loading   → true while we check if someone is already logged in
//   loginWithEmail, requestOtp, verifyOtp, register, logout
import { useState, useEffect } from 'react'
import { AuthContext } from './AuthContext'
import * as authService from '../services/authService'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // On first load: is a user already logged in (saved in localStorage)?
  useEffect(() => {
    authService
      .getCurrentUser()
      .then(setUser)
      .finally(() => setLoading(false))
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

  async function register(details) {
    const u = await authService.register(details)
    setUser(u)
    return u
  }

  function logout() {
    authService.logout()
    setUser(null)
  }

  const value = {
    user,
    loading,
    loginWithEmail,
    requestOtp: authService.requestOtp, // doesn't change the user, so no wrapper needed
    verifyOtp,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
